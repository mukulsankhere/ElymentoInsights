// @vitest-environment node
import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server/app';
import { MAX_LEADS_PER_IP_WINDOW } from '../../server/leadsService';

async function startLeadsTestServer() {
  const app = createApiApp({
    now: () => 1_760_000_000_000,
    mailer: async () => ({ delivery: 'email' }),
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to resolve ephemeral port');
  }
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

describe('server leads & HTTP middleware integration', () => {
  const activeServers: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    while (activeServers.length > 0) {
      await activeServers.pop()!.close();
    }
  });

  it('handles POST /api/contact and POST /api/demo end-to-end with validation & 429 limits', async () => {
    const srv = await startLeadsTestServer();
    activeServers.push(srv);

    const badContact = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Only Name', email: 'bad-email', phone: '123' }),
    });
    expect(badContact.status).toBe(400);

    const okContact = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Riya Verma',
        email: 'riya@apex.in',
        phone: '+91 98765 43210',
        message: 'Looking for SAP B1 rollout',
      }),
    });
    expect(okContact.status).toBe(200);
    const contactBody = await okContact.json();
    expect(contactBody.ok).toBe(true);
    expect(contactBody.referenceId).toMatch(/^CNT-/);

    const okDemo = await fetch(`${srv.baseUrl}/api/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Mehta',
        company: 'Apex Distributors',
        email: 'aarav@apex.in',
        phone: '+91 98200 11223',
        erp: 'SAP',
        teamSize: '50–250 Distributors',
        focus: 'Elymento DMS',
      }),
    });
    expect(okDemo.status).toBe(200);
    const demoBody = await okDemo.json();
    expect(demoBody.ok).toBe(true);
    expect(demoBody.referenceId).toMatch(/^DEM-/);

    // Exhaust remaining IP cap (3 requests already sent above: badContact, okContact, okDemo)
    for (let i = 3; i < MAX_LEADS_PER_IP_WINDOW; i++) {
      const res = await fetch(`${srv.baseUrl}/api/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Aarav Mehta',
          company: 'Apex Distributors',
          email: 'aarav@apex.in',
          phone: '+91 98200 11223',
        }),
      });
      expect(res.status).toBe(200);
    }

    const capped = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Riya Verma',
        email: 'riya@apex.in',
        phone: '+91 98765 43210',
      }),
    });
    expect(capped.status).toBe(429);
  });

  it('returns clean 400 on malformed JSON, 413 on oversized payloads, and safe security headers', async () => {
    const srv = await startLeadsTestServer();
    activeServers.push(srv);

    const badJson = await fetch(`${srv.baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email": "broken-json',
    });
    expect(badJson.status).toBe(400);
    expect(await badJson.json()).toEqual({ error: 'Invalid JSON request body.' });
    expect(badJson.headers.get('x-content-type-options')).toBe('nosniff');
    expect(badJson.headers.get('cache-control')).toBe('no-store');
    expect(badJson.headers.get('x-powered-by')).toBeNull();

    const oversized = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test User',
        email: 'user@apex.in',
        phone: '+91 9876543210',
        message: 'A'.repeat(20_000),
      }),
    });
    expect(oversized.status).toBe(413);
    expect(await oversized.json()).toEqual({ error: 'Request payload too large.' });
  });

  it('requires authentication on GET /api/demo and returns only the signed-in user demo requests', async () => {
    const app = createApiApp({
      now: () => 1_760_000_000_000,
      generateOtp: () => '448822',
      mailer: async () => ({ delivery: 'email' }),
    });
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Port allocation failed');
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    activeServers.push({
      close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
    });

    // Unauthenticated GET /api/demo is blocked
    const unauthGet = await fetch(`${baseUrl}/api/demo`);
    expect(unauthGet.status).toBe(401);

    // Sign up & verify user
    await fetch(`${baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav@apex.in',
        mode: 'signup',
        fullName: 'Aarav Mehta',
        companyName: 'Apex Distributors',
      }),
    });
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@apex.in', otp: '448822' }),
    });
    const { token } = (await verifyRes.json()) as { token: string };

    // Submit a demo request belonging to aarav@apex.in and one belonging to someone else
    const ownDemo = await fetch(`${baseUrl}/api/demo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Aarav Mehta',
        company: 'Apex Distributors',
        email: 'aarav@apex.in',
        phone: '+91 98200 11223',
        erp: 'Zoho',
        teamSize: '250+ Distributors',
      }),
    });
    expect(ownDemo.status).toBe(200);
    const ownBody = (await ownDemo.json()) as { ok: boolean; referenceId: string; demoRequest?: { erp: string } };
    expect(ownBody.ok).toBe(true);
    expect(ownBody.demoRequest?.erp).toBe('Zoho');

    await fetch(`${baseUrl}/api/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Other Lead',
        company: 'Other Corp',
        email: 'other@corp.in',
        phone: '+91 99112 23344',
        erp: 'SAP',
      }),
    });

    const listRes = await fetch(`${baseUrl}/api/demo`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      ok: boolean;
      demoRequests: Array<{ id: string; company: string; email: string }>;
    };
    expect(listBody.ok).toBe(true);
    expect(listBody.demoRequests).toHaveLength(1);
    expect(listBody.demoRequests[0].id).toBe(ownBody.referenceId);
    expect(listBody.demoRequests[0].email).toBe('aarav@apex.in');
  });
});
