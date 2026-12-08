export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, maxLen);
}

export function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function isValidEmail(email: string): boolean {
  const normalized = email.trim();
  return normalized.length > 0 && normalized.length <= 254 && EMAIL_REGEX.test(normalized);
}

export function cleanOtpDigits(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\D/g, '').slice(0, 6) : '';
}

export function deriveNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'User';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 80);
}

export function isSafePreviewUrl(url: unknown): url is string {
  return (
    typeof url === 'string' &&
    url.startsWith('https://ethereal.email/message/')
  );
}

export function validateDemoForm(fields: {
  name: string;
  company: string;
  email: string;
  phone: string;
}): string | null {
  if (!fields.name.trim() || !fields.company.trim()) {
    return 'Please enter your name and company name.';
  }
  if (!isValidEmail(fields.email)) {
    return 'Please enter a valid work email address.';
  }
  const phoneDigits = fields.phone.replace(/\D/g, '');
  if (fields.phone.trim().length < 7 || phoneDigits.length < 7) {
    return 'Please enter a valid phone number.';
  }
  return null;
}

export function validateContactForm(fields: {
  fullName: string;
  email: string;
  phone: string;
}): string | null {
  if (!fields.fullName.trim()) {
    return 'Please enter your full name.';
  }
  if (!isValidEmail(fields.email)) {
    return 'Please enter a valid email address.';
  }
  const phoneDigits = fields.phone.replace(/\D/g, '');
  if (fields.phone.trim().length < 7 || phoneDigits.length < 7) {
    return 'Please enter a valid phone number.';
  }
  return null;
}

export function validateAuthForm(fields: {
  mode: 'signin' | 'signup';
  fullName: string;
  companyName: string;
  email: string;
}): string | null {
  if (fields.mode === 'signup') {
    if (!fields.fullName.trim()) {
      return 'Please enter your full name.';
    }
    if (!fields.companyName.trim()) {
      return 'Please enter your company name.';
    }
  }
  if (!isValidEmail(fields.email)) {
    return 'Please enter a valid work email address.';
  }
  return null;
}
