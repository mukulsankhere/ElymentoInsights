// @vitest-environment node
import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server/app';
import {
  MAX_SENDS_PER_WINDOW,
  MAX_VERIFY_ATTEMPTS,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  SESSION_TTL_MS,
} from '../../server/authService';
import { buildOtpEmailContent } from '../../server/mailer';

interface SentMailRecord {
  to: string;
  recipientName: string;
  otp: string;
  mode: 'signin' | 'signup';
}

async function startTestServer(options?: {
  initialTimeMs?: number;
  fixedOtp?: string;
  failMail?: boolean;
  isProduction?: boolean;
  liveEmailConfigured?: boolean;
}) {
  let currentTimeMs = options?.initialTimeMs ?? 1_760_000_000_000;
  const sentMails: SentMailRecord[] = [];

  const app = createApiApp({
    now: () => currentTimeMs,
    generateOtp: () => options?.fixedOtp ?? '482910',
    isProduction: options?.isProduction ?? false,
    isLiveEmailConfigured: () => options?.liveEmailConfigured ?? false,
    mailer: async (params) => {
      if (options?.failMail) {
        throw new Error('SMTP connection refused');
      }
      sentMails.push(params);
      return {
        delivery: 'test-inbox',
        previewUrl: 'https://ethereal.email/message/test-preview-id',
      };
    },
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to resolve ephemeral port');
  }
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    sentMails,
    advanceTime: (ms: number) => {
      currentTimeMs += ms;
    },
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

describe('server OTP authentication & API integration', () => {
  const activeServers: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    while (activeServers.length > 0) {
      const srv = activeServers.pop()!;
      await srv.close();
    }
  });

  it('escapes HTML characters cleanly in OTP email templates', () => {
    const emailContent = buildOtpEmailContent({
      recipientName: '<Aarav & "Mehta">',
      otp: '123456',
      mode: 'signup',
    });
    expect(emailContent.subject).toContain('123456');
    expect(emailContent.html).toContain('&lt;Aarav &amp; &quot;Mehta&quot;&gt;');
    expect(emailContent.html).not.toContain('<Aarav');
    expect(emailContent.text).toContain('123456');
  });

  it('reports email config status and 404 for unknown API routes', async () => {
    const srv = await startTestServer({ liveEmailConfigured: true });
    activeServers.push(srv);

    const statusRes = await fetch(`${srv.baseUrl}/api/auth/config-status`);
    expect(statusRes.status).toBe(200);
    expect(await statusRes.json()).toEqual({ emailConfigured: true });

    const notFoundRes = await fetch(`${srv.baseUrl}/api/unknown-route`);
    expect(notFoundRes.status).toBe(404);
    expect(await notFoundRes.json()).toEqual({ error: 'API endpoint not found.' });
  });

  it('runs complete signup OTP -> verify -> session -> signout lifecycle', async () => {
    const srv = await startTestServer({ fixedOtp: '654321' });
    activeServers.push(srv);

    // 1. Rejects missing signup fields
    const badSignup = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@apex.in', mode: 'signup', fullName: '' }),
    });
    expect(badSignup.status).toBe(400);

    // 2. Dispatches OTP email for valid signup
    const sendRes = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: '  Aarav@Apex.in ',
        mode: 'signup',
        fullName: 'Aarav Mehta',
        companyName: 'Apex Distribution',
      }),
    });
    expect(sendRes.status).toBe(200);
    const sendData = await sendRes.json();
    expect(sendData.ok).toBe(true);
    expect(sendData.delivery).toBe('test-inbox');
    expect(srv.sentMails).toHaveLength(1);
    expect(srv.sentMails[0]).toMatchObject({
      to: 'aarav@apex.in',
      recipientName: 'Aarav Mehta',
      otp: '654321',
      mode: 'signup',
    });

    // 3. Rejects invalid OTP format
    const badFormat = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@apex.in', otp: '12ab' }),
    });
    expect(badFormat.status).toBe(400);

    // 4. Verifies valid OTP and creates Bearer session
    const verifyRes = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@apex.in', otp: '654321' }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyData = await verifyRes.json();
    expect(verifyData.token).toContain('.');
    expect(verifyData.user).toMatchObject({
      fullName: 'Aarav Mehta',
      companyName: 'Apex Distribution',
      email: 'aarav@apex.in',
    });

    // 5. Prevents OTP replay after single-use consumption
    const replayRes = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@apex.in', otp: '654321' }),
    });
    expect(replayRes.status).toBe(400);

    // 6. Validates active Bearer session and blocks tampered tokens
    const meRes = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${verifyData.token}` },
    });
    expect(meRes.status).toBe(200);

    const tamperedRes = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${verifyData.token}tampered` },
    });
    expect(tamperedRes.status).toBe(401);

    // 7. Signout revokes token immediately
    const signOutRes = await fetch(`${srv.baseUrl}/api/auth/signout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${verifyData.token}` },
    });
    expect(signOutRes.status).toBe(200);

    const afterSignOutMe = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${verifyData.token}` },
    });
    expect(afterSignOutMe.status).toBe(401);
  });

  it('enforces sign-up-first, resend cooldown, 15m send cap, OTP expiry, attempt lockout, and session TTL', async () => {
    const srv = await startTestServer({ fixedOtp: '112233' });
    activeServers.push(srv);

    // 0. Unregistered user cannot sign in before signing up
    const unregisteredSignin = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ops@apex.in', mode: 'signin' }),
    });
    expect(unregisteredSignin.status).toBe(404);

    // Send #1 (signup) succeeds
    const first = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ops@apex.in',
        mode: 'signup',
        fullName: 'Ops Lead',
        companyName: 'Apex Ops',
      }),
    });
    expect(first.status).toBe(200);

    // Immediate resend triggers 30s cooldown (429)
    const immediateResend = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ops@apex.in',
        mode: 'signup',
        fullName: 'Ops Lead',
        companyName: 'Apex Ops',
      }),
    });
    expect(immediateResend.status).toBe(429);

    // Wrong verification attempts lock out after MAX_VERIFY_ATTEMPTS
    for (let i = 1; i < MAX_VERIFY_ATTEMPTS; i++) {
      const wrong = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ops@apex.in', otp: '999999' }),
      });
      expect(wrong.status).toBe(401);
    }
    const locked = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ops@apex.in', otp: '999999' }),
    });
    expect(locked.status).toBe(429);

    // Advance past cooldown & send OTP that will expire after OTP_TTL_MS
    srv.advanceTime(RESEND_COOLDOWN_MS + 100);
    const second = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ops@apex.in',
        mode: 'signup',
        fullName: 'Ops Lead',
        companyName: 'Apex Ops',
      }),
    });
    expect(second.status).toBe(200);

    srv.advanceTime(OTP_TTL_MS + 1000);
    const expiredVerify = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ops@apex.in', otp: '112233' }),
    });
    expect(expiredVerify.status).toBe(400);

    // Exhaust window rate limit (already 2 sends; send remaining up to MAX_SENDS_PER_WINDOW)
    for (let s = 2; s < MAX_SENDS_PER_WINDOW; s++) {
      srv.advanceTime(RESEND_COOLDOWN_MS + 100);
      const okSend = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ops@apex.in',
          mode: 'signup',
          fullName: 'Ops Lead',
          companyName: 'Apex Ops',
        }),
      });
      expect(okSend.status).toBe(200);
    }
    srv.advanceTime(RESEND_COOLDOWN_MS + 100);
    const capped = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ops@apex.in',
        mode: 'signup',
        fullName: 'Ops Lead',
        companyName: 'Apex Ops',
      }),
    });
    expect(capped.status).toBe(429);

    // Verify signup -> subsequent signin -> session expires after SESSION_TTL_MS
    const freshSignup = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'leader@apex.in',
        mode: 'signup',
        fullName: 'Leader',
        companyName: 'Apex Group',
      }),
    });
    expect(freshSignup.status).toBe(200);
    const freshVerify = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'leader@apex.in', otp: '112233' }),
    });
    const { token } = await freshVerify.json();

    // Duplicate signup blocked with 409, while signin succeeds
    srv.advanceTime(RESEND_COOLDOWN_MS + 100);
    const dupRes = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'leader@apex.in',
        mode: 'signup',
        fullName: 'Leader',
        companyName: 'Apex Group',
      }),
    });
    expect(dupRes.status).toBe(409);

    const registeredSignin = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'leader@apex.in', mode: 'signin' }),
    });
    expect(registeredSignin.status).toBe(200);

    srv.advanceTime(SESSION_TTL_MS + 1000);
    const expiredSession = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(expiredSession.status).toBe(401);
  });

  it('omits internal mailer detail on 503 errors in production mode', async () => {
    const srv = await startTestServer({ failMail: true, isProduction: true });
    activeServers.push(srv);

    const res = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'user@apex.in',
        mode: 'signup',
        fullName: 'Test User',
        companyName: 'Apex Co',
      }),
    });
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.error).toContain('Could not send verification email');
    expect(data.detail).toBeUndefined();
  });
});
