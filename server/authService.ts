import crypto from 'node:crypto';
import {
  isValidEmail,
  normalizeEmail,
  sanitizeText,
} from '../src/lib/validation.ts';
import { createDatabase } from './db.ts';
import type { AppDatabase } from './db.ts';
import type { OtpMailer } from './mailer.ts';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 30 * 1000;
export const MAX_VERIFY_ATTEMPTS = 5;
export const MAX_SENDS_PER_WINDOW = 6;
export const MAX_IP_SENDS_PER_WINDOW = 25;
export const MAX_IP_VERIFIES_PER_WINDOW = 40;
export const SEND_WINDOW_MS = 15 * 60 * 1000;
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_STORE_ENTRIES = 10_000;

export interface UserProfile {
  fullName: string;
  companyName: string;
  email: string;
}

export interface StoredUserRecord extends UserProfile {
  createdAt: number;
  lastLoginAt: number | null;
}

export interface LoginEventRecord {
  email: string;
  eventType: 'signup' | 'signin';
  clientIp: string;
  createdAt: number;
}

export interface SignedUser extends UserProfile {
  signedInAt: string;
}

interface OtpChallengeRow {
  email: string;
  otp_hash: Uint8Array;
  expires_at: number;
  attempts: number;
  last_sent_at: number;
  mode: 'signin' | 'signup';
  full_name: string;
  company_name: string;
}

interface UserRow {
  email: string;
  full_name: string;
  company_name: string;
  created_at: number;
  last_login_at: number | null;
}

interface SessionRow {
  session_id: string;
  email: string;
  full_name: string;
  company_name: string;
  signed_in_at: string;
  created_at: number;
  expires_at: number;
}

export interface AuthServiceOptions {
  db?: AppDatabase;
  dbPath?: string;
  now?: () => number;
  sessionSecret?: string;
  generateOtp?: () => string;
  mailer: OtpMailer;
}

export type ServiceResponse<T> =
  | { status: 200; body: T }
  | {
      status: 400 | 401 | 404 | 409 | 429 | 503;
      body: { error: string; retryAfterSeconds?: number; detail?: string };
    };

function formatSignedInDate(nowMs: number): string {
  return new Date(nowMs).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function createAuthService(options: AuthServiceOptions) {
  const db = options.db ?? createDatabase(options.dbPath);
  const now = options.now ?? (() => Date.now());
  const generateOtp = options.generateOtp ?? (() => String(crypto.randomInt(100000, 1000000)));
  const sessionSigningKey = options.sessionSecret
    ? Buffer.from(options.sessionSecret, 'utf8')
    : crypto.randomBytes(32);

  const sendRateStore = new Map<string, number[]>();
  const ipSendRateStore = new Map<string, number[]>();
  const ipVerifyRateStore = new Map<string, number[]>();

  const getUserStmt = db.prepare(
    'SELECT email, full_name, company_name, created_at, last_login_at FROM users WHERE email = ?'
  );
  const insertUserStmt = db.prepare(
    'INSERT INTO users (email, full_name, company_name, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)'
  );
  const updateLastLoginStmt = db.prepare('UPDATE users SET last_login_at = ? WHERE email = ?');

  const getChallengeStmt = db.prepare(
    'SELECT email, otp_hash, expires_at, attempts, last_sent_at, mode, full_name, company_name FROM otp_challenges WHERE email = ?'
  );
  const upsertChallengeStmt = db.prepare(`
    INSERT INTO otp_challenges (email, otp_hash, expires_at, attempts, last_sent_at, mode, full_name, company_name)
    VALUES (?, ?, ?, 0, ?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET
      otp_hash = excluded.otp_hash,
      expires_at = excluded.expires_at,
      attempts = 0,
      last_sent_at = excluded.last_sent_at,
      mode = excluded.mode,
      full_name = excluded.full_name,
      company_name = excluded.company_name
  `);
  const incrementAttemptsStmt = db.prepare(
    'UPDATE otp_challenges SET attempts = attempts + 1 WHERE email = ?'
  );
  const deleteChallengeStmt = db.prepare('DELETE FROM otp_challenges WHERE email = ?');
  const pruneChallengesStmt = db.prepare('DELETE FROM otp_challenges WHERE expires_at < ?');

  const insertSessionStmt = db.prepare(`
    INSERT INTO sessions (session_id, email, full_name, company_name, signed_in_at, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const getSessionStmt = db.prepare(`
    SELECT s.session_id, s.email, s.full_name, s.company_name, s.signed_in_at, s.created_at, s.expires_at
    FROM sessions s
    INNER JOIN users u ON u.email = s.email
    WHERE s.session_id = ?
  `);
  const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE session_id = ?');
  const pruneSessionsStmt = db.prepare('DELETE FROM sessions WHERE expires_at < ?');

  const insertLoginEventStmt = db.prepare(
    'INSERT INTO login_events (email, event_type, client_ip, created_at) VALUES (?, ?, ?, ?)'
  );
  const getLoginEventsStmt = db.prepare(
    'SELECT email, event_type, client_ip, created_at FROM login_events WHERE email = ? ORDER BY id ASC'
  );

  function pruneExpired(currentMs: number) {
    pruneChallengesStmt.run(currentMs);
    pruneSessionsStmt.run(currentMs);
    if (sendRateStore.size > MAX_STORE_ENTRIES) {
      for (const [k, arr] of sendRateStore.entries()) {
        if (arr.every((ts) => currentMs - ts >= SEND_WINDOW_MS)) sendRateStore.delete(k);
      }
    }
    if (ipSendRateStore.size > MAX_STORE_ENTRIES) ipSendRateStore.clear();
    if (ipVerifyRateStore.size > MAX_STORE_ENTRIES) ipVerifyRateStore.clear();
  }

  function isWithinIpLimit(
    store: Map<string, number[]>,
    clientIp: string,
    limit: number,
    currentMs: number,
    recordHit: boolean
  ): boolean {
    const key = sanitizeText(clientIp || 'unknown', 64) || 'unknown';
    const recent = (store.get(key) || []).filter((ts) => currentMs - ts < SEND_WINDOW_MS);
    if (recent.length >= limit) {
      store.set(key, recent);
      return false;
    }
    if (recordHit) {
      recent.push(currentMs);
    }
    store.set(key, recent);
    return true;
  }

  function hashOtp(email: string, otp: string): Buffer {
    return crypto.createHmac('sha256', sessionSigningKey).update(`otp:${email}:${otp}`).digest();
  }

  function signSessionToken(sessionId: string): string {
    const sig = crypto
      .createHmac('sha256', sessionSigningKey)
      .update(sessionId)
      .digest('base64url');
    return `${sessionId}.${sig}`;
  }

  function verifyBearerToken(
    authHeader: string | undefined
  ): { sessionId: string; user: SignedUser } | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const dotIdx = token.indexOf('.');
    if (dotIdx <= 0) return null;

    const sessionId = token.slice(0, dotIdx);
    const providedSig = token.slice(dotIdx + 1);
    if (!sessionId || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', sessionSigningKey)
      .update(sessionId)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const row = getSessionStmt.get(sessionId) as SessionRow | undefined;
    if (!row) return null;
    if (now() > row.expires_at) {
      deleteSessionStmt.run(sessionId);
      return null;
    }

    return {
      sessionId,
      user: {
        fullName: row.full_name,
        companyName: row.company_name,
        email: row.email,
        signedInAt: row.signed_in_at,
      },
    };
  }

  async function requestOtp(
    input: {
      email?: unknown;
      mode?: unknown;
      fullName?: unknown;
      companyName?: unknown;
    },
    clientIp = 'unknown'
  ): Promise<
    ServiceResponse<{
      ok: true;
      delivery: 'email' | 'test-inbox';
      previewUrl?: string;
      expiresInSeconds: number;
      cooldownSeconds: number;
    }>
  > {
    const email = normalizeEmail(input.email);
    const mode: 'signin' | 'signup' = input.mode === 'signup' ? 'signup' : 'signin';
    const fullName = sanitizeText(input.fullName, 80);
    const companyName = sanitizeText(input.companyName, 100);

    if (!isValidEmail(email)) {
      return { status: 400, body: { error: 'Please enter a valid work email address.' } };
    }

    if (mode === 'signup' && (!fullName || !companyName)) {
      return {
        status: 400,
        body: { error: 'Please enter both your full name and company name.' },
      };
    }

    const currentMs = now();
    pruneExpired(currentMs);

    if (!isWithinIpLimit(ipSendRateStore, clientIp, MAX_IP_SENDS_PER_WINDOW, currentMs, false)) {
      return {
        status: 429,
        body: { error: 'Too many verification requests from this network. Please try again later.' },
      };
    }

    const knownUser = getUserStmt.get(email) as UserRow | undefined;

    if (mode === 'signin' && !knownUser) {
      isWithinIpLimit(ipSendRateStore, clientIp, MAX_IP_SENDS_PER_WINDOW, currentMs, true);
      return {
        status: 404,
        body: { error: 'No account found for this email. Please sign up first to create your account.' },
      };
    }

    if (mode === 'signup' && knownUser) {
      isWithinIpLimit(ipSendRateStore, clientIp, MAX_IP_SENDS_PER_WINDOW, currentMs, true);
      return {
        status: 409,
        body: { error: 'An account with this email already exists. Please sign in instead.' },
      };
    }

    const existingChallenge = getChallengeStmt.get(email) as OtpChallengeRow | undefined;
    if (existingChallenge && currentMs - existingChallenge.last_sent_at < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil(
        (RESEND_COOLDOWN_MS - (currentMs - existingChallenge.last_sent_at)) / 1000
      );
      return {
        status: 429,
        body: {
          error: `Please wait ${waitSec}s before requesting another code.`,
          retryAfterSeconds: waitSec,
        },
      };
    }

    const recentSends = (sendRateStore.get(email) || []).filter(
      (ts) => currentMs - ts < SEND_WINDOW_MS
    );
    if (recentSends.length >= MAX_SENDS_PER_WINDOW) {
      return {
        status: 429,
        body: { error: 'Too many code requests for this email. Please try again later.' },
      };
    }

    const otp = generateOtp();
    const resolvedName = mode === 'signup' ? fullName : knownUser!.full_name;
    const resolvedCompany = mode === 'signup' ? companyName : knownUser!.company_name;

    try {
      const mailResult = await options.mailer({
        to: email,
        recipientName: resolvedName,
        otp,
        mode,
      });

      upsertChallengeStmt.run(
        email,
        hashOtp(email, otp),
        currentMs + OTP_TTL_MS,
        currentMs,
        mode,
        resolvedName,
        resolvedCompany
      );
      recentSends.push(currentMs);
      sendRateStore.set(email, recentSends);
      isWithinIpLimit(ipSendRateStore, clientIp, MAX_IP_SENDS_PER_WINDOW, currentMs, true);

      return {
        status: 200,
        body: {
          ok: true,
          delivery: mailResult.delivery,
          previewUrl: mailResult.previewUrl,
          expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
          cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to dispatch email OTP.';
      return {
        status: 503,
        body: {
          error:
            'Could not send verification email. Configure SMTP_* or RESEND_API_KEY in Settings → Secrets and try again.',
          detail: msg,
        },
      };
    }
  }

  function verifyOtp(
    input: {
      email?: unknown;
      otp?: unknown;
    },
    clientIp = 'unknown'
  ): ServiceResponse<{ ok: true; token: string; user: SignedUser }> {
    const email = normalizeEmail(input.email);
    const otp = (typeof input.otp === 'string' ? input.otp : '').replace(/\s+/g, '');

    const currentMs = now();
    if (!isWithinIpLimit(ipVerifyRateStore, clientIp, MAX_IP_VERIFIES_PER_WINDOW, currentMs, true)) {
      return {
        status: 429,
        body: { error: 'Too many verification attempts from this network. Please try again later.' },
      };
    }

    if (!isValidEmail(email)) {
      return { status: 400, body: { error: 'Invalid email address.' } };
    }
    if (!/^\d{6}$/.test(otp)) {
      return { status: 400, body: { error: 'Please enter the 6-digit verification code.' } };
    }

    const challenge = getChallengeStmt.get(email) as OtpChallengeRow | undefined;
    if (!challenge) {
      return {
        status: 400,
        body: { error: 'No active verification code found. Please request a new code.' },
      };
    }

    if (currentMs > challenge.expires_at) {
      deleteChallengeStmt.run(email);
      return {
        status: 400,
        body: { error: 'Your verification code has expired. Please request a new one.' },
      };
    }

    const nextAttempts = challenge.attempts + 1;
    if (nextAttempts > MAX_VERIFY_ATTEMPTS) {
      deleteChallengeStmt.run(email);
      return {
        status: 429,
        body: { error: 'Too many incorrect attempts. Please request a new verification code.' },
      };
    }

    const candidateHash = hashOtp(email, otp);
    const storedHash = Buffer.from(challenge.otp_hash);
    const matches =
      candidateHash.length === storedHash.length &&
      crypto.timingSafeEqual(candidateHash, storedHash);

    if (!matches) {
      const remaining = MAX_VERIFY_ATTEMPTS - nextAttempts;
      if (remaining <= 0) {
        deleteChallengeStmt.run(email);
        return {
          status: 429,
          body: { error: 'Too many incorrect attempts. Please request a new verification code.' },
        };
      }
      incrementAttemptsStmt.run(email);
      return {
        status: 401,
        body: {
          error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
      };
    }

    const sanitizedIp = sanitizeText(clientIp || 'unknown', 64) || 'unknown';
    const sessionId = crypto.randomBytes(24).toString('hex');
    const signedInAt = formatSignedInDate(currentMs);
    let resolvedProfile: UserProfile;

    db.exec('BEGIN IMMEDIATE');
    try {
      deleteChallengeStmt.run(email);
      const existingUser = getUserStmt.get(email) as UserRow | undefined;

      if (challenge.mode === 'signup') {
        if (existingUser) {
          db.exec('ROLLBACK');
          return {
            status: 409,
            body: { error: 'An account with this email already exists. Please sign in instead.' },
          };
        }
        insertUserStmt.run(email, challenge.full_name, challenge.company_name, currentMs, currentMs);
        resolvedProfile = {
          fullName: challenge.full_name,
          companyName: challenge.company_name,
          email,
        };
        insertLoginEventStmt.run(email, 'signup', sanitizedIp, currentMs);
      } else {
        if (!existingUser) {
          db.exec('ROLLBACK');
          return {
            status: 404,
            body: {
              error: 'No account found for this email. Please sign up first to create your account.',
            },
          };
        }
        updateLastLoginStmt.run(currentMs, email);
        resolvedProfile = {
          fullName: existingUser.full_name,
          companyName: existingUser.company_name,
          email,
        };
        insertLoginEventStmt.run(email, 'signin', sanitizedIp, currentMs);
      }

      insertSessionStmt.run(
        sessionId,
        email,
        resolvedProfile.fullName,
        resolvedProfile.companyName,
        signedInAt,
        currentMs,
        currentMs + SESSION_TTL_MS
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const signedUser: SignedUser = {
      ...resolvedProfile,
      signedInAt,
    };

    return {
      status: 200,
      body: {
        ok: true,
        token: signSessionToken(sessionId),
        user: signedUser,
      },
    };
  }

  function getSession(authHeader: string | undefined): ServiceResponse<{ ok: true; user: SignedUser }> {
    const verified = verifyBearerToken(authHeader);
    if (!verified) {
      return { status: 401, body: { error: 'Unauthorized session.' } };
    }
    return { status: 200, body: { ok: true, user: verified.user } };
  }

  function signOut(authHeader: string | undefined): { status: 200; body: { ok: true } } {
    const verified = verifyBearerToken(authHeader);
    if (verified) {
      deleteSessionStmt.run(verified.sessionId);
    }
    return { status: 200, body: { ok: true } };
  }

  function getUserByEmail(rawEmail: string): StoredUserRecord | null {
    const row = getUserStmt.get(normalizeEmail(rawEmail)) as UserRow | undefined;
    if (!row) return null;
    return {
      email: row.email,
      fullName: row.full_name,
      companyName: row.company_name,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    };
  }

  function getLoginEvents(rawEmail: string): LoginEventRecord[] {
    const rows = getLoginEventsStmt.all(normalizeEmail(rawEmail)) as Array<{
      email: string;
      event_type: 'signup' | 'signin';
      client_ip: string;
      created_at: number;
    }>;
    return rows.map((row) => ({
      email: row.email,
      eventType: row.event_type,
      clientIp: row.client_ip,
      createdAt: row.created_at,
    }));
  }

  return {
    requestOtp,
    verifyOtp,
    getSession,
    signOut,
    getUserByEmail,
    getLoginEvents,
  };
}
