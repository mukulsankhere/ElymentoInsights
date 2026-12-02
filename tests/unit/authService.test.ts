// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
  it('requires sign-up before sign-in, blocks duplicate sign-ups, and logs signup/signin history', async () => {
    let time = 1_760_000_000_000;
    const service = createAuthService({
      now: () => time,
      generateOtp: () => '246810',
      mailer: async () => ({ delivery: 'email' }),
    });

    // Unregistered user cannot sign in before signing up
    const blockedSignin = await service.requestOtp(
      { email: 'rohan.deshmukh@vendor.co', mode: 'signin' },
      '10.0.0.2'
    );
    expect(blockedSignin.status).toBe(404);
    expect(service.getUserByEmail('rohan.deshmukh@vendor.co')).toBeNull();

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

    // Duplicate sign-up with already-registered email is rejected cleanly
    time += RESEND_COOLDOWN_MS + 100;
    const dupSignup = await service.requestOtp(
      {
        email: 'priya.sharma@apex.in',
        mode: 'signup',
        fullName: 'Priya S',
        companyName: 'Other Co',
      },
      '10.0.0.1'
    );
    expect(dupSignup.status).toBe(409);

    // Later sign-in succeeds and restores stored user profile + records login event
    const signinSend = await service.requestOtp({ email: 'priya.sharma@apex.in', mode: 'signin' }, '10.0.0.1');
    expect(signinSend.status).toBe(200);
    const relogin = service.verifyOtp({ email: 'priya.sharma@apex.in', otp: '246810' }, '10.0.0.1');
    expect(relogin.status).toBe(200);
    if (relogin.status === 200) {
      expect(relogin.body.user.fullName).toBe('Priya Sharma');
      expect(relogin.body.user.companyName).toBe('Apex Traders');
    }

    const storedUser = service.getUserByEmail('priya.sharma@apex.in');
    expect(storedUser).not.toBeNull();
    expect(storedUser!.fullName).toBe('Priya Sharma');

    const events = service.getLoginEvents('priya.sharma@apex.in');
    expect(events.map((e) => e.eventType)).toEqual(['signup', 'signin']);
  });

  it('persists sign-up records and active sessions across service restarts via SQLite file', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'elymento-auth-'));
    const dbPath = path.join(tmpDir, 'test.db');
    let time = 1_760_000_000_000;
    const secret = 'persistent-test-session-secret-key';

    try {
      const firstInstance = createAuthService({
        dbPath,
        now: () => time,
        sessionSecret: secret,
        generateOtp: () => '334455',
        mailer: async () => ({ delivery: 'email' }),
      });

      await firstInstance.requestOtp(
        {
          email: 'mukul@elymento.ai',
          mode: 'signup',
          fullName: 'Mukul Gurjar',
          companyName: 'Elymento Corp',
        },
        '10.0.0.5'
      );
      const created = firstInstance.verifyOtp({ email: 'mukul@elymento.ai', otp: '334455' }, '10.0.0.5');
      expect(created.status).toBe(200);
      if (created.status !== 200) throw new Error('expected 200');

      // Spin up a brand new service instance pointing to the same SQLite database
      time += RESEND_COOLDOWN_MS + 100;
      const restartedInstance = createAuthService({
        dbPath,
        now: () => time,
        sessionSecret: secret,
        generateOtp: () => '667788',
        mailer: async () => ({ delivery: 'email' }),
      });

      expect(restartedInstance.getSession(`Bearer ${created.body.token}`).status).toBe(200);
      const signinRes = await restartedInstance.requestOtp(
        { email: 'mukul@elymento.ai', mode: 'signin' },
        '10.0.0.5'
      );
      expect(signinRes.status).toBe(200);
      const verifiedSignin = restartedInstance.verifyOtp(
        { email: 'mukul@elymento.ai', otp: '667788' },
        '10.0.0.5'
      );
      expect(verifiedSignin.status).toBe(200);
      if (verifiedSignin.status === 200) {
        expect(verifiedSignin.body.user.fullName).toBe('Mukul Gurjar');
        expect(verifiedSignin.body.user.companyName).toBe('Elymento Corp');
      }
      expect(restartedInstance.getLoginEvents('mukul@elymento.ai').map((e) => e.eventType)).toEqual([
        'signup',
        'signin',
      ]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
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
        { email: `user${i}@example.com`, mode: 'signup', fullName: `User ${i}`, companyName: 'Apex Co' },
        '203.0.113.99'
      );
      expect(ok.status).toBe(200);
    }

    const ipBlockedSend = await service.requestOtp(
      { email: 'overflow@example.com', mode: 'signup', fullName: 'Overflow', companyName: 'Apex Co' },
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

    await service.requestOtp(
      { email: 'admin@elymento.ai', mode: 'signup', fullName: 'Admin User', companyName: 'Elymento' },
      '127.0.0.1'
    );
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
