import crypto from 'node:crypto';
import {
  isValidEmail,
  normalizeEmail,
  sanitizeText,
  validateContactForm,
  validateDemoForm,
} from '../src/lib/validation.ts';

export const LEAD_RATE_WINDOW_MS = 15 * 60 * 1000;
export const MAX_LEADS_PER_IP_WINDOW = 15;
const MAX_STORED_LEADS = 1000;

const ALLOWED_ERPS = new Set(['Tally', 'Busy', 'SAP', 'Zoho', 'Other']);
const ALLOWED_SCALES = new Set([
  '15–50 Distributors',
  '50–250 Distributors',
  '250+ Distributors',
]);

export interface LeadSubmission {
  id: string;
  type: 'contact' | 'demo';
  name: string;
  email: string;
  phone: string;
  company?: string;
  erp?: string;
  teamSize?: string;
  focus?: string;
  message?: string;
  createdAt: string;
}

export function createLeadsService(options: { now?: () => number } = {}) {
  const now = options.now ?? (() => Date.now());
  const ipRateStore = new Map<string, number[]>();
  const submissions: LeadSubmission[] = [];

  function checkAndRecordRateLimit(clientIp: string): boolean {
    const currentMs = now();
    const key = sanitizeText(clientIp || 'unknown', 64) || 'unknown';
    const recent = (ipRateStore.get(key) || []).filter(
      (ts) => currentMs - ts < LEAD_RATE_WINDOW_MS
    );
    if (recent.length >= MAX_LEADS_PER_IP_WINDOW) {
      ipRateStore.set(key, recent);
      return false;
    }
    recent.push(currentMs);
    ipRateStore.set(key, recent);
    if (ipRateStore.size > 5000) {
      for (const [ip, timestamps] of ipRateStore.entries()) {
        if (timestamps.every((ts) => currentMs - ts >= LEAD_RATE_WINDOW_MS)) {
          ipRateStore.delete(ip);
        }
      }
    }
    return true;
  }

  function recordLead(entry: LeadSubmission) {
    submissions.push(entry);
    if (submissions.length > MAX_STORED_LEADS) {
      submissions.shift();
    }
  }

  function submitContact(
    input: {
      fullName?: unknown;
      email?: unknown;
      phone?: unknown;
      message?: unknown;
    },
    clientIp = 'unknown'
  ) {
    if (!checkAndRecordRateLimit(clientIp)) {
      return {
        status: 429 as const,
        body: { error: 'Too many inquiries submitted. Please try again shortly.' },
      };
    }

    const fullName = sanitizeText(input.fullName, 80);
    const email = normalizeEmail(input.email);
    const phone = sanitizeText(input.phone, 24);
    const message = sanitizeText(input.message, 1000);

    const error = validateContactForm({ fullName, email, phone });
    if (error || !isValidEmail(email)) {
      return {
        status: 400 as const,
        body: { error: error || 'Please enter a valid email address.' },
      };
    }

    const id = `CNT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const createdAt = new Date(now()).toISOString();
    recordLead({
      id,
      type: 'contact',
      name: fullName,
      email,
      phone,
      message,
      createdAt,
    });

    return {
      status: 200 as const,
      body: { ok: true as const, referenceId: id, receivedAt: createdAt },
    };
  }

  function submitDemo(
    input: {
      name?: unknown;
      company?: unknown;
      email?: unknown;
      phone?: unknown;
      erp?: unknown;
      teamSize?: unknown;
      focus?: unknown;
    },
    clientIp = 'unknown'
  ) {
    if (!checkAndRecordRateLimit(clientIp)) {
      return {
        status: 429 as const,
        body: { error: 'Too many demo requests submitted. Please try again shortly.' },
      };
    }

    const name = sanitizeText(input.name, 80);
    const company = sanitizeText(input.company, 100);
    const email = normalizeEmail(input.email);
    const phone = sanitizeText(input.phone, 24);
    const rawErp = sanitizeText(input.erp, 32);
    const rawScale = sanitizeText(input.teamSize, 40);
    const focus = sanitizeText(input.focus, 80);

    const error = validateDemoForm({ name, company, email, phone });
    if (error || !isValidEmail(email)) {
      return {
        status: 400 as const,
        body: { error: error || 'Please enter a valid work email address.' },
      };
    }

    const erp = ALLOWED_ERPS.has(rawErp) ? rawErp : 'Tally';
    const teamSize = ALLOWED_SCALES.has(rawScale) ? rawScale : '15–50 Distributors';

    const id = `DEM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const createdAt = new Date(now()).toISOString();
    recordLead({
      id,
      type: 'demo',
      name,
      company,
      email,
      phone,
      erp,
      teamSize,
      focus: focus || undefined,
      createdAt,
    });

    return {
      status: 200 as const,
      body: { ok: true as const, referenceId: id, receivedAt: createdAt },
    };
  }

  return {
    submitContact,
    submitDemo,
    listSubmissions: () => [...submissions],
  };
}
