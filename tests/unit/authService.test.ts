// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  createAuthService,
  MAX_IP_SENDS_PER_WINDOW,
  MAX_IP_VERIFIES_PER_WINDOW,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  SESSION_TTL_MS,
} from '../../server/authService';

describe('authService unit tests', () => {
  it('supports signin name derivation and persists signup profile for subsequent sign-ins', async () => {
    let time = 1_760_000_000_000;
    const service = createAuthService({
      now: () => time,
      generateOtp: () => '246810',
      mailer: async () => ({ delivery: 'email' }),
    });

    // Sign up first to save profile
    const signupSend = await service.requestOtp(
      {
        email: '  Priya.Sharma@Apex.in ',
        mode: 'signup',
        fullName: 'Priya Sharma',
        companyName: 'Apex Traders',
      },
      '10.0.0.1'
    );
    expect(signupSend.status).toBe(200);
    const signupVerify = service.verifyOtp({ email: 'priya.sharma@apex.in', otp: '246810' }, '10.0.0.1');
    expect(signupVerify.status).toBe(200);
    if (signupVerify.status === 200) {
      expect(signupVerify.body.user.fullName).toBe('Priya Sharma');
      expect(signupVerify.body.user.companyName).toBe('Apex Traders');
    }

    // Later sign-in restores stored user profile
    time += RESEND_COOLDOWN_MS + 100;
    await service.requestOtp({ email: 'priya.sharma@apex.in', mode: 'signin' }, '10.0.0.1');
    const relogin = service.verifyOtp({ email: 'priya.sharma@apex.in', otp: '246810' }, '10.0.0.1');
    expect(relogin.status).toBe(200);
    if (relogin.status === 200) {
      expect(relogin.body.user.fullName).toBe('Priya Sharma');
      expect(relogin.body.user.companyName).toBe('Apex Traders');
    }

    // First-time sign-in derives display name cleanly from email prefix
    await service.requestOtp({ email: 'rohan.deshmukh@vendor.co', mode: 'signin' }, '10.0.0.2');
    const firstSignin = service.verifyOtp({ email: 'rohan.deshmukh@vendor.co', otp: '246810' }, '10.0.0.2');
    expect(firstSignin.status).toBe(200);
    if (firstSignin.status === 200) {
      expect(firstSignin.body.user.fullName).toBe('Rohan Deshmukh');
      expect(firstSignin.body.user.companyName).toBe('Elymento Workspace');
    }
  });

  it('enforces per-IP caps across different email addresses for both sends and verifications', async () => {
    const time = 1_760_000_000_000;
    const service = createAuthService({
      now: () => time,
      generateOtp: () => '111222',
      mailer: async () => ({ delivery: 'email' }),
    });

    for (let i = 0; i < MAX_IP_SENDS_PER_WINDOW; i++) {
      const ok = await service.requestOtp(
        { email: `user${i}@example.com`, mode: 'signin' },
        '203.0.113.99'
      );
      expect(ok.status).toBe(200);
    }

    const ipBlockedSend = await service.requestOtp(
      { email: 'overflow@example.com', mode: 'signin' },
      '203.0.113.99'
    );
    expect(ipBlockedSend.status).toBe(429);

    // Different IP is unaffected for sends, test IP verify cap
    for (let i = 0; i < MAX_IP_VERIFIES_PER_WINDOW; i++) {
      const res = service.verifyOtp({ email: 'missing@example.com', otp: '111222' }, '203.0.113.55');
      expect(res.status).toBe(400);
    }

    const ipBlockedVerify = service.verifyOtp(
      { email: 'missing@example.com', otp: '111222' },
      '203.0.113.55'
    );
    expect(ipBlockedVerify.status).toBe(429);
  });

  it('rejects malformed Bearer tokens and expires old sessions cleanly', async () => {
    let time = 1_760_000_000_000;
    const service = createAuthService({
      now: () => time,
      sessionSecret: 'test-secret-key-for-unit-tests',
      generateOtp: () => '998877',
      mailer: async () => ({ delivery: 'email' }),
    });

    await service.requestOtp({ email: 'admin@elymento.ai', mode: 'signin' }, '127.0.0.1');
    const verified = service.verifyOtp({ email: 'admin@elymento.ai', otp: '998877' }, '127.0.0.1');
    expect(verified.status).toBe(200);
    if (verified.status !== 200) throw new Error('expected 200');

    expect(service.getSession(undefined).status).toBe(401);
    expect(service.getSession('Basic abc').status).toBe(401);
    expect(service.getSession('Bearer invalid-no-dot').status).toBe(401);
    expect(service.getSession(`Bearer ${verified.body.token}`).status).toBe(200);

    time += OTP_TTL_MS;
    expect(service.getSession(`Bearer ${verified.body.token}`).status).toBe(200);

    time += SESSION_TTL_MS;
    expect(service.getSession(`Bearer ${verified.body.token}`).status).toBe(401);
  });
});
