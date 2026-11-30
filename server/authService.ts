import crypto from 'node:crypto';
import {
  deriveNameFromEmail,
  isValidEmail,
  normalizeEmail,
  sanitizeText,
} from '../src/lib/validation.ts';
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

export interface SignedUser extends UserProfile {
  signedInAt: string;
}

interface OtpChallenge {
  otpHash: Buffer;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
  mode: 'signin' | 'signup';
  fullName: string;
  companyName: string;
}

interface SessionRecord {
  email: string;
  user: SignedUser;
  expiresAt: number;
}

export interface AuthServiceOptions {
  now?: () => number;
  sessionSecret?: string;
  generateOtp?: () => string;
  mailer: OtpMailer;
}

export type ServiceResponse<T> =
  | { status: 200; body: T }
  | { status: 400 | 401 | 429 | 503; body: { error: string; retryAfterSeconds?: number; detail?: string } };

function formatSignedInDate(nowMs: number): string {
  return new Date(nowMs).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function createAuthService(options: AuthServiceOptions) {
  const now = options.now ?? (() => Date.now());
  const generateOtp = options.generateOtp ?? (() => String(crypto.randomInt(100000, 1000000)));
  const otpSigningKey = crypto.randomBytes(32);
  const sessionSigningKey = options.sessionSecret
    ? Buffer.from(options.sessionSecret, 'utf8')
    : crypto.randomBytes(32);

  const otpStore = new Map<string, OtpChallenge>();
  const sendRateStore = new Map<string, number[]>();
  const ipSendRateStore = new Map<string, number[]>();
  const ipVerifyRateStore = new Map<string, number[]>();
  const usersByEmail = new Map<string, UserProfile>();
  const activeSessions = new Map<string, SessionRecord>();

  function pruneExpired(currentMs: number) {
    for (const [k, v] of otpStore.entries()) {
      if (currentMs > v.expiresAt) otpStore.delete(k);
    }
    for (const [k, s] of activeSessions.entries()) {
      if (currentMs > s.expiresAt) activeSessions.delete(k);
    }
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
    return crypto.createHmac('sha256', otpSigningKey).update(`${email}:${otp}`).digest();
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
  ): { sessionId: string; record: SessionRecord } | null {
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

    const record = activeSessions.get(sessionId);
    if (!record) return null;
    if (now() > record.expiresAt) {
      activeSessions.delete(sessionId);
      return null;
    }
    return { sessionId, record };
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

    const existing = otpStore.get(email);
    if (existing && currentMs - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (currentMs - existing.lastSentAt)) / 1000);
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
    const knownUser = usersByEmail.get(email);
    const resolvedName =
      mode === 'signup' ? fullName : knownUser?.fullName || deriveNameFromEmail(email);
    const resolvedCompany =
      mode === 'signup' ? companyName : knownUser?.companyName || 'Elymento Workspace';

    try {
      const mailResult = await options.mailer({
        to: email,
        recipientName: resolvedName,
        otp,
        mode,
      });

      otpStore.set(email, {
        otpHash: hashOtp(email, otp),
        expiresAt: currentMs + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: currentMs,
        mode,
        fullName: resolvedName,
        companyName: resolvedCompany,
      });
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

    const challenge = otpStore.get(email);
    if (!challenge) {
      return {
        status: 400,
        body: { error: 'No active verification code found. Please request a new code.' },
      };
    }

    if (currentMs > challenge.expiresAt) {
      otpStore.delete(email);
      return {
        status: 400,
        body: { error: 'Your verification code has expired. Please request a new one.' },
      };
    }

    challenge.attempts += 1;
    if (challenge.attempts > MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(email);
      return {
        status: 429,
        body: { error: 'Too many incorrect attempts. Please request a new verification code.' },
      };
    }

    const candidateHash = hashOtp(email, otp);
    const matches =
      candidateHash.length === challenge.otpHash.length &&
      crypto.timingSafeEqual(candidateHash, challenge.otpHash);

    if (!matches) {
      const remaining = MAX_VERIFY_ATTEMPTS - challenge.attempts;
      if (remaining <= 0) {
        otpStore.delete(email);
        return {
          status: 429,
          body: { error: 'Too many incorrect attempts. Please request a new verification code.' },
        };
      }
      return {
        status: 401,
        body: {
          error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
      };
    }

    otpStore.delete(email);

    const profile: UserProfile = {
      fullName: challenge.fullName,
      companyName: challenge.companyName,
      email,
    };
    usersByEmail.set(email, profile);

    const sessionId = crypto.randomBytes(24).toString('hex');
    const signedUser: SignedUser = {
      ...profile,
      signedInAt: formatSignedInDate(currentMs),
    };
    activeSessions.set(sessionId, {
      email,
      user: signedUser,
      expiresAt: currentMs + SESSION_TTL_MS,
    });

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
    return { status: 200, body: { ok: true, user: verified.record.user } };
  }

  function signOut(authHeader: string | undefined): { status: 200; body: { ok: true } } {
    const verified = verifyBearerToken(authHeader);
    if (verified) {
      activeSessions.delete(verified.sessionId);
    }
    return { status: 200, body: { ok: true } };
  }

  return {
    requestOtp,
    verifyOtp,
    getSession,
    signOut,
  };
}
