import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import nodemailer from 'nodemailer';
import type { TestAccount } from 'nodemailer';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Runtime-ephemeral HMAC secrets unless explicitly configured in server env
const OTP_SIGNING_KEY = crypto.randomBytes(32);
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET
  ? Buffer.from(process.env.SESSION_SECRET, 'utf8')
  : crypto.randomBytes(32);

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;
const MAX_SENDS_PER_WINDOW = 6;
const SEND_WINDOW_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface OtpChallenge {
  otpHash: Buffer;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
  mode: 'signin' | 'signup';
  fullName: string;
  companyName: string;
}

interface UserProfile {
  fullName: string;
  companyName: string;
  email: string;
}

interface SessionRecord {
  email: string;
  user: UserProfile & { signedInAt: string };
  expiresAt: number;
}

const otpStore = new Map<string, OtpChallenge>();
const sendRateStore = new Map<string, number[]>();
const usersByEmail = new Map<string, UserProfile>();
const activeSessions = new Map<string, SessionRecord>();

let cachedEtherealAccount: TestAccount | null = null;

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, maxLen);
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function deriveNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'User';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 80);
}

function formatSignedInDate(): string {
  return new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function hasLiveEmailConfig(): boolean {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim() &&
      (process.env.SMTP_HOST?.trim() ||
        process.env.SMTP_USER.trim().toLowerCase().endsWith('@gmail.com'))
  );
  return hasResend || hasSmtp;
}

function buildOtpEmailContent(params: {
  recipientName: string;
  otp: string;
  mode: 'signin' | 'signup';
}): { subject: string; text: string; html: string } {
  const actionLabel =
    params.mode === 'signup' ? 'Verify Your Email' : 'Your Sign-In Code';
  const subject = `${params.otp} — Elymento Insights Verification Code`;
  const safeName = escapeHtml(params.recipientName || 'there');
  const safeOtp = escapeHtml(params.otp);

  const text = [
    `Hi ${params.recipientName || 'there'},`,
    '',
    `Your Elymento Insights verification code is: ${params.otp}`,
    '',
    'This one-time code expires in 5 minutes and can only be used once.',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#DCE7FA; padding:32px 16px; color:#091B46;">
      <div style="max-width:480px; margin:0 auto; background:#FFFFFF; border-radius:16px; padding:32px; border:1px solid #C2D4F6;">
        <div style="font-size:12px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:#2865B0;">
          ELYMENTO INSIGHTS
        </div>
        <h1 style="font-size:22px; font-weight:700; color:#091B46; margin:10px 0 8px;">
          ${actionLabel}
        </h1>
        <p style="font-size:14px; line-height:1.6; color:#4E5E7A; margin:0 0 20px;">
          Hi ${safeName}, use the one-time verification code below to complete your sign in. It expires in 5 minutes.
        </p>
        <div style="background:#F2F6FE; border:1px solid #AEC7F3; border-radius:12px; padding:18px; text-align:center; margin-bottom:20px;">
          <span style="font-size:30px; font-weight:700; letter-spacing:0.28em; color:#091B46; font-family:monospace;">
            ${safeOtp}
          </span>
        </div>
        <p style="font-size:12px; line-height:1.5; color:#5C6B84; margin:0;">
          For your security, never share this code with anyone. If you did not request this email, please ignore it.
        </p>
      </div>
    </div>
  `;

  return { subject, text, html };
}

async function sendOtpEmail(params: {
  to: string;
  recipientName: string;
  otp: string;
  mode: 'signin' | 'signup';
}): Promise<{ delivery: 'email' | 'test-inbox'; previewUrl?: string }> {
  const { subject, text, html } = buildOtpEmailContent({
    recipientName: params.recipientName,
    otp: params.otp,
    mode: params.mode,
  });

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromAddr =
      process.env.RESEND_FROM?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      'Elymento Insights <onboarding@resend.dev>';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [params.to],
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Email provider rejected request (${res.status}): ${errBody.slice(0, 140)}`);
    }
    return { delivery: 'email' };
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost =
    process.env.SMTP_HOST?.trim() ||
    (smtpUser?.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE === 'true' || port === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
    });
    const fromAddr =
      process.env.SMTP_FROM?.trim() || `Elymento Insights <${smtpUser}>`;

    await transporter.sendMail({
      from: fromAddr,
      to: params.to,
      subject,
      text,
      html,
    });
    return { delivery: 'email' };
  }

  // Fallback for preview environments without live SMTP/Resend secrets configured
  if (!cachedEtherealAccount) {
    cachedEtherealAccount = await nodemailer.createTestAccount();
  }
  const testTransporter = nodemailer.createTransport({
    host: cachedEtherealAccount.smtp.host,
    port: cachedEtherealAccount.smtp.port,
    secure: cachedEtherealAccount.smtp.secure,
    auth: {
      user: cachedEtherealAccount.user,
      pass: cachedEtherealAccount.pass,
    },
  });

  const info = await testTransporter.sendMail({
    from: `"Elymento Insights" <${cachedEtherealAccount.user}>`,
    to: params.to,
    subject,
    text,
    html,
  });

  const rawPreviewUrl = nodemailer.getTestMessageUrl(info);
  const safePreviewUrl =
    typeof rawPreviewUrl === 'string' &&
    rawPreviewUrl.startsWith('https://ethereal.email/message/')
      ? rawPreviewUrl
      : undefined;

  return { delivery: 'test-inbox', previewUrl: safePreviewUrl };
}

function signSessionToken(sessionId: string): string {
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(sessionId)
    .digest('base64url');
  return `${sessionId}.${sig}`;
}

function verifyBearerToken(authHeader: string | undefined): {
  sessionId: string;
  record: SessionRecord;
} | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const sessionId = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!sessionId || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(sessionId)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  const record = activeSessions.get(sessionId);
  if (!record) return null;
  if (Date.now() > record.expiresAt) {
    activeSessions.delete(sessionId);
    return null;
  }
  return { sessionId, record };
}

function hashOtp(email: string, otp: string): Buffer {
  return crypto
    .createHmac('sha256', OTP_SIGNING_KEY)
    .update(`${email}:${otp}`)
    .digest();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/auth/config-status', (_req: Request, res: Response) => {
    res.json({ emailConfigured: hasLiveEmailConfig() });
  });

  app.post('/api/auth/send-otp', async (req: Request, res: Response) => {
    try {
      const email = normalizeEmail(req.body?.email);
      const mode: 'signin' | 'signup' =
        req.body?.mode === 'signup' ? 'signup' : 'signin';
      const fullName = sanitizeText(req.body?.fullName, 80);
      const companyName = sanitizeText(req.body?.companyName, 100);

      if (!isValidEmail(email)) {
        return res
          .status(400)
          .json({ error: 'Please enter a valid work email address.' });
      }

      if (mode === 'signup' && (!fullName || !companyName)) {
        return res.status(400).json({
          error: 'Please enter both your full name and company name.',
        });
      }

      const now = Date.now();
      const existing = otpStore.get(email);
      if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
        const waitSec = Math.ceil(
          (RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000
        );
        return res.status(429).json({
          error: `Please wait ${waitSec}s before requesting another code.`,
          retryAfterSeconds: waitSec,
        });
      }

      const recentSends = (sendRateStore.get(email) || []).filter(
        (ts) => now - ts < SEND_WINDOW_MS
      );
      if (recentSends.length >= MAX_SENDS_PER_WINDOW) {
        return res.status(429).json({
          error: 'Too many code requests for this email. Please try again later.',
        });
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const knownUser = usersByEmail.get(email);
      const resolvedName =
        mode === 'signup'
          ? fullName
          : knownUser?.fullName || deriveNameFromEmail(email);
      const resolvedCompany =
        mode === 'signup'
          ? companyName
          : knownUser?.companyName || 'Elymento Workspace';

      const mailResult = await sendOtpEmail({
        to: email,
        recipientName: resolvedName,
        otp,
        mode,
      });

      otpStore.set(email, {
        otpHash: hashOtp(email, otp),
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
        mode,
        fullName: resolvedName,
        companyName: resolvedCompany,
      });
      recentSends.push(now);
      sendRateStore.set(email, recentSends);

      return res.json({
        ok: true,
        delivery: mailResult.delivery,
        previewUrl: mailResult.previewUrl,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to dispatch email OTP.';
      return res.status(503).json({
        error:
          'Could not send verification email. Configure SMTP_* or RESEND_API_KEY in Settings → Secrets and try again.',
        detail: isProduction ? undefined : msg,
      });
    }
  });

  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const otpRaw = typeof req.body?.otp === 'string' ? req.body.otp : '';
    const otp = otpRaw.replace(/\s+/g, '');

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res
        .status(400)
        .json({ error: 'Please enter the 6-digit verification code.' });
    }

    const challenge = otpStore.get(email);
    if (!challenge) {
      return res.status(400).json({
        error: 'No active verification code found. Please request a new code.',
      });
    }

    if (Date.now() > challenge.expiresAt) {
      otpStore.delete(email);
      return res.status(400).json({
        error: 'Your verification code has expired. Please request a new one.',
      });
    }

    challenge.attempts += 1;
    if (challenge.attempts > MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(email);
      return res.status(429).json({
        error:
          'Too many incorrect attempts. Please request a new verification code.',
      });
    }

    const candidateHash = hashOtp(email, otp);
    const matches =
      candidateHash.length === challenge.otpHash.length &&
      crypto.timingSafeEqual(candidateHash, challenge.otpHash);

    if (!matches) {
      const remaining = MAX_VERIFY_ATTEMPTS - challenge.attempts;
      if (remaining <= 0) {
        otpStore.delete(email);
        return res.status(429).json({
          error:
            'Too many incorrect attempts. Please request a new verification code.',
        });
      }
      return res.status(401).json({
        error: `Incorrect verification code. ${remaining} attempt${
          remaining === 1 ? '' : 's'
        } remaining.`,
      });
    }

    // Consume OTP so it cannot be reused
    otpStore.delete(email);

    const profile: UserProfile = {
      fullName: challenge.fullName,
      companyName: challenge.companyName,
      email,
    };
    usersByEmail.set(email, profile);

    const sessionId = crypto.randomBytes(24).toString('hex');
    const signedUser = {
      ...profile,
      signedInAt: formatSignedInDate(),
    };
    activeSessions.set(sessionId, {
      email,
      user: signedUser,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    const token = signSessionToken(sessionId);
    return res.json({
      ok: true,
      token,
      user: signedUser,
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const verified = verifyBearerToken(req.headers.authorization);
    if (!verified) {
      return res.status(401).json({ error: 'Unauthorized session.' });
    }
    return res.json({ ok: true, user: verified.record.user });
  });

  app.post('/api/auth/signout', (req: Request, res: Response) => {
    const verified = verifyBearerToken(req.headers.authorization);
    if (verified) {
      activeSessions.delete(verified.sessionId);
    }
    return res.json({ ok: true });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(
          path.resolve(process.cwd(), 'index.html'),
          'utf-8'
        );
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

 app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
