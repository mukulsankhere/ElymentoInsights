import crypto from 'node:crypto';
import {
  isValidEmail,
  normalizeEmail,
  sanitizeText,
  validateContactForm,
  validateDemoForm,
} from '../src/lib/validation.ts';
import { createDatabase } from './db.ts';
import type { AppDatabase } from './db.ts';

export const LEAD_RATE_WINDOW_MS = 15 * 60 * 1000;
export const MAX_LEADS_PER_IP_WINDOW = 15;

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

interface LeadRow {
  id: string;
  type: 'contact' | 'demo';
  name: string;
  email: string;
  phone: string;
  company: string | null;
  erp: string | null;
  team_size: string | null;
  focus: string | null;
  message: string | null;
  created_at: string;
}

export interface DemoRequestRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  erp: string;
  teamSize: string;
  focus?: string;
  status: string;
  userEmail?: string;
  createdAt: string;
}

interface DemoRequestRow {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  erp: string;
  team_size: string;
  focus: string | null;
  status: string;
  user_email: string | null;
  created_at: string;
}

export function createLeadsService(options: { db?: AppDatabase; dbPath?: string; now?: () => number } = {}) {
  const db = options.db ?? createDatabase(options.dbPath);
  const now = options.now ?? (() => Date.now());
  const ipRateStore = new Map<string, number[]>();

  const insertLeadStmt = db.prepare(`
    INSERT INTO leads (id, type, name, email, phone, company, erp, team_size, focus, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertDemoRequestStmt = db.prepare(`
    INSERT INTO demo_requests (id, name, company, email, phone, erp, team_size, focus, status, user_email, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const listLeadsStmt = db.prepare(
    'SELECT id, type, name, email, phone, company, erp, team_size, focus, message, created_at FROM leads ORDER BY rowid ASC'
  );
  const listAllDemoRequestsStmt = db.prepare(
    'SELECT id, name, company, email, phone, erp, team_size, focus, status, user_email, created_at FROM demo_requests ORDER BY rowid DESC'
  );
  const listDemoRequestsByEmailStmt = db.prepare(
    "SELECT id, name, company, email, phone, erp, team_size, focus, status, user_email, created_at FROM demo_requests WHERE LOWER(email) = ? OR LOWER(COALESCE(user_email, '')) = ? ORDER BY rowid DESC"
  );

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
    insertLeadStmt.run(
      entry.id,
      entry.type,
      entry.name,
      entry.email,
      entry.phone,
      entry.company ?? null,
      entry.erp ?? null,
      entry.teamSize ?? null,
      entry.focus ?? null,
      entry.message ?? null,
      entry.createdAt
    );
  }

  function recordDemoRequest(entry: DemoRequestRecord) {
    db.exec('BEGIN IMMEDIATE');
    try {
      insertDemoRequestStmt.run(
        entry.id,
        entry.name,
        entry.company,
        entry.email,
        entry.phone,
        entry.erp,
        entry.teamSize,
        entry.focus ?? null,
        entry.status,
        entry.userEmail ?? null,
        entry.createdAt
      );
      insertLeadStmt.run(
        entry.id,
        'demo',
        entry.name,
        entry.email,
        entry.phone,
        entry.company,
        entry.erp,
        entry.teamSize,
        entry.focus ?? null,
        null,
        entry.createdAt
      );
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback failure
      }
      throw err;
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
    clientIp = 'unknown',
    authenticatedUserEmail?: string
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
    const normalizedUserEmail = authenticatedUserEmail
      ? normalizeEmail(authenticatedUserEmail)
      : undefined;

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
    const demoRecord: DemoRequestRecord = {
      id,
      name,
      company,
      email,
      phone,
      erp,
      teamSize,
      focus: focus || undefined,
      status: 'confirmed',
      userEmail: normalizedUserEmail,
      createdAt,
    };
    recordDemoRequest(demoRecord);

    return {
      status: 200 as const,
      body: {
        ok: true as const,
        referenceId: id,
        receivedAt: createdAt,
        demoRequest: {
          id: demoRecord.id,
          company: demoRecord.company,
          erp: demoRecord.erp,
          teamSize: demoRecord.teamSize,
          focus: demoRecord.focus,
          status: demoRecord.status,
          createdAt: demoRecord.createdAt,
        },
      },
    };
  }

  function listSubmissions(): LeadSubmission[] {
    const rows = listLeadsStmt.all() as unknown as LeadRow[];
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      name: row.name,
      email: row.email,
      phone: row.phone,
      company: row.company ?? undefined,
      erp: row.erp ?? undefined,
      teamSize: row.team_size ?? undefined,
      focus: row.focus ?? undefined,
      message: row.message ?? undefined,
      createdAt: row.created_at,
    }));
  }

  function listDemoRequests(userEmail?: string): DemoRequestRecord[] {
    let rows: DemoRequestRow[];
    if (userEmail !== undefined) {
      const normalized = normalizeEmail(userEmail);
      if (!normalized) return [];
      rows = listDemoRequestsByEmailStmt.all(normalized, normalized) as unknown as DemoRequestRow[];
    } else {
      rows = listAllDemoRequestsStmt.all() as unknown as DemoRequestRow[];
    }

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      company: row.company,
      email: row.email,
      phone: row.phone,
      erp: row.erp,
      teamSize: row.team_size,
      focus: row.focus ?? undefined,
      status: row.status,
      userEmail: row.user_email ?? undefined,
      createdAt: row.created_at,
    }));
  }

  return {
    submitContact,
    submitDemo,
    listSubmissions,
    listDemoRequests,
  };
}
