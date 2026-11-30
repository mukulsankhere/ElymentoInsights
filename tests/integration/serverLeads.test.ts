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
});
