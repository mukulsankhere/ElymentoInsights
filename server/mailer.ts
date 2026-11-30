import nodemailer from 'nodemailer';
import type { TestAccount } from 'nodemailer';
import { isSafePreviewUrl } from '../src/lib/validation.ts';

export interface OtpMailParams {
  to: string;
  recipientName: string;
  otp: string;
  mode: 'signin' | 'signup';
}

export interface OtpMailResult {
  delivery: 'email' | 'test-inbox';
  previewUrl?: string;
}

export type OtpMailer = (params: OtpMailParams) => Promise<OtpMailResult>;

let cachedEtherealAccount: TestAccount | null = null;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function hasLiveEmailConfig(): boolean {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const smtpUser = process.env.SMTP_USER?.trim();
  const hasSmtp = Boolean(
    smtpUser &&
      process.env.SMTP_PASS?.trim() &&
      (process.env.SMTP_HOST?.trim() || smtpUser.toLowerCase().endsWith('@gmail.com'))
  );
  return hasResend || hasSmtp;
}

export function buildOtpEmailContent(params: {
  recipientName: string;
  otp: string;
  mode: 'signin' | 'signup';
}): { subject: string; text: string; html: string } {
  const actionLabel = params.mode === 'signup' ? 'Verify Your Email' : 'Your Sign-In Code';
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

const SMTP_TIMEOUT_MS = 10_000;

function hasCrlf(value: string): boolean {
  return /[\r\n]/.test(value);
}

export async function sendOtpEmail(params: OtpMailParams): Promise<OtpMailResult> {
  if (hasCrlf(params.to) || hasCrlf(params.otp)) {
    throw new Error('Invalid email header parameters.');
  }

  const { subject, text, html } = buildOtpEmailContent(params);

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromAddr =
      process.env.RESEND_FROM?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      'Elymento Insights <onboarding@resend.dev>';
    if (hasCrlf(fromAddr)) {
      throw new Error('Invalid sender configuration.');
    }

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
      signal: AbortSignal.timeout(SMTP_TIMEOUT_MS),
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
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: 15_000,
    });
    const fromAddr = process.env.SMTP_FROM?.trim() || `Elymento Insights <${smtpUser}>`;
    if (hasCrlf(fromAddr)) {
      throw new Error('Invalid sender configuration.');
    }

    await transporter.sendMail({
      from: fromAddr,
      to: params.to,
      subject,
      text,
      html,
    });
    return { delivery: 'email' };
  }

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
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: 15_000,
  });

  const info = await testTransporter.sendMail({
    from: `"Elymento Insights" <${cachedEtherealAccount.user}>`,
    to: params.to,
    subject,
    text,
    html,
  });

  const rawPreviewUrl = nodemailer.getTestMessageUrl(info);
  return {
    delivery: 'test-inbox',
    previewUrl: isSafePreviewUrl(rawPreviewUrl) ? rawPreviewUrl : undefined,
  };
}
