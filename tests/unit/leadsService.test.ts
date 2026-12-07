// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  createLeadsService,
  LEAD_RATE_WINDOW_MS,
  MAX_LEADS_PER_IP_WINDOW,
} from '../../server/leadsService';

describe('leadsService unit tests', () => {
  it('validates contact and demo fields, strips markup, and allowlists ERP/scale enums', () => {
    const service = createLeadsService({ now: () => 1_760_000_000_000 });

    expect(service.submitContact({ fullName: '', email: 'a@b.co', phone: '9876543' }).status).toBe(400);
    expect(service.submitDemo({ name: 'Aarav', company: '', email: 'a@b.co', phone: '9876543' }).status).toBe(400);

    const contactRes = service.submitContact({
      fullName: '<b>Riya</b> Verma',
      email: ' Riya@Apex.IN ',
      phone: '+91 98765 43210',
      message: '<script>alert(1)</script>Interested in Tally sync',
    });
    expect(contactRes.status).toBe(200);
    if (contactRes.status === 200) {
      expect(contactRes.body.referenceId).toMatch(/^CNT-[A-F0-9]{8}$/);
    }

    const demoRes = service.submitDemo({
      name: 'Vikram Patel',
      company: 'Patel FMCG',
      email: 'vikram@patel.in',
      phone: '9820011223',
      erp: 'ArbitraryUnlistedERP',
      teamSize: '1,000,000 Evil Scale',
      focus: 'Elymento DMS',
    });
    expect(demoRes.status).toBe(200);
    if (demoRes.status === 200) {
      expect(demoRes.body.referenceId).toMatch(/^DEM-[A-F0-9]{8}$/);
    }

    const saved = service.listSubmissions();
    expect(saved).toHaveLength(2);
    expect(saved[0].name).toBe('bRiya/b Verma');
    expect(saved[0].email).toBe('riya@apex.in');
    expect(saved[0].message).not.toContain('<');
    expect(saved[1].erp).toBe('Tally');
    expect(saved[1].teamSize).toBe('15–50 Distributors');

    const demos = service.listDemoRequests();
    expect(demos).toHaveLength(1);
    expect(demos[0].company).toBe('Patel FMCG');
    expect(demos[0].erp).toBe('Tally');
    expect(demos[0].status).toBe('confirmed');
    expect(service.listDemoRequests('VIKRAM@PATEL.IN')).toHaveLength(1);
    expect(service.listDemoRequests('other@company.in')).toHaveLength(0);
  });

  it('enforces sliding-window per-IP lead submission rate limits and resets after expiry', () => {
    let time = 1_760_000_000_000;
    const service = createLeadsService({ now: () => time });

    for (let i = 0; i < MAX_LEADS_PER_IP_WINDOW; i++) {
      const ok = service.submitContact(
        { fullName: 'Test User', email: 'test@company.in', phone: '+91 9876543210' },
        '198.51.100.10'
      );
      expect(ok.status).toBe(200);
    }

    const blocked = service.submitDemo(
      { name: 'Test', company: 'Co', email: 'test@company.in', phone: '+91 9876543210' },
      '198.51.100.10'
    );
    expect(blocked.status).toBe(429);

    time += LEAD_RATE_WINDOW_MS + 1000;
    const afterWindow = service.submitDemo(
      { name: 'Test', company: 'Co', email: 'test@company.in', phone: '+91 9876543210' },
      '198.51.100.10'
    );
    expect(afterWindow.status).toBe(200);
  });
});
