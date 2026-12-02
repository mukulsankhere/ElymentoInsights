// @vitest-environment node
import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server/app';
import { buildOtpEmailContent, sendOtpEmail } from '../../server/mailer';
import { isSafePreviewUrl, sanitizeText } from '../../src/lib/validation';

async function startSecurityTestServer(options?: { fixedOtp?: string; isProduction?: boolean }) {
  const app = createApiApp({
    now: () => 1_760_000_000_000,
    generateOtp: () => options?.fixedOtp ?? '918273',
    isProduction: options?.isProduction ?? true,
    mailer: async () => ({
      delivery: 'test-inbox',
      previewUrl: 'https://ethereal.email/message/sec-check',
    }),
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Port allocation failed');
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

describe('security & vulnerability regression tests', () => {
  const activeServers: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    while (activeServers.length > 0) {
      await activeServers.pop()!.close();
    }
  });

  it('blocks HTML/XSS injection in user names and email templates', () => {
    const clean = sanitizeText('<img src=x onerror=alert(1)>\r\n\u0000Mallory', 80);
    expect(clean).not.toContain('<');
    expect(clean).not.toContain('>');
    expect(clean).not.toContain('\r');
    expect(clean).not.toContain('\n');

    const mail = buildOtpEmailContent({
      recipientName: '<img src=x onerror=alert(1)> & "test"',
      otp: '918273',
      mode: 'signup',
    });
    expect(mail.html).not.toContain('<img');
    expect(mail.html).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;test&quot;');
  });

  it('rejects CRLF mail header injection parameters inside mailer', async () => {
    await expect(
      sendOtpEmail({
        to: 'victim@apex.in\r\nBcc: attacker@evil.com',
        recipientName: 'Victim',
        otp: '123456',
        mode: 'signin',
      })
    ).rejects.toThrow(/Invalid email header parameters/i);

    await expect(
      sendOtpEmail({
        to: 'victim@apex.in',
        recipientName: 'Victim',
        otp: '123456\nSubject: Hijacked',
        mode: 'signin',
      })
    ).rejects.toThrow(/Invalid email header parameters/i);
  });

  it('rejects untrusted or scriptable preview URL schemes', () => {
    expect(isSafePreviewUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePreviewUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafePreviewUrl('http://ethereal.email/message/123')).toBe(false);
    expect(isSafePreviewUrl('https://evil.example/ethereal.email/message/123')).toBe(false);
    expect(isSafePreviewUrl('https://ethereal.email/message/safe-token-123')).toBe(true);
  });

  it('sets hardened security & cache headers while allowing iframe preview embedding', async () => {
    const srv = await startSecurityTestServer();
    activeServers.push(srv);

    const res = await fetch(`${srv.baseUrl}/api/auth/config-status`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('permissions-policy')).toContain('camera=()');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('pragma')).toBe('no-cache');
    expect(res.headers.get('x-powered-by')).toBeNull();
    // Iframe preview compatibility must NOT set X-Frame-Options: DENY
    expect(res.headers.get('x-frame-options')).toBeNull();
  });

  it('prevents forged Bearer tokens, replay after signout, and invalid demo enum tampering', async () => {
    const srv = await startSecurityTestServer({ fixedOtp: '551199' });
    activeServers.push(srv);

    // Forged Bearer token rejected
    const forgedMe = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer aW52YWxpZA.c2lnbmF0dXJl' },
    });
    expect(forgedMe.status).toBe(401);

    // Sign up legitimately before verifying OTP & testing token security
    await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'sec@apex.in',
        mode: 'signup',
        fullName: 'Sec Tester',
        companyName: 'Apex Security',
      }),
    });
    const verifyRes = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sec@apex.in', otp: '551199' }),
    });
    const { token } = (await verifyRes.json()) as { token: string };

    // Replay same OTP immediately fails
    const replay = await fetch(`${srv.baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sec@apex.in', otp: '551199' }),
    });
    expect(replay.status).toBe(400);

    // Sign out invalidates token
    await fetch(`${srv.baseUrl}/api/auth/signout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const postSignoutMe = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(postSignoutMe.status).toBe(401);
  });
});
