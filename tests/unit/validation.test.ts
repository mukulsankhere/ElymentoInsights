import { describe, expect, it } from 'vitest';
import {
  cleanOtpDigits,
  deriveNameFromEmail,
  isSafePreviewUrl,
  isValidEmail,
  normalizeEmail,
  sanitizeText,
  validateAuthForm,
  validateContactForm,
  validateDemoForm,
} from '../../src/lib/validation';

describe('validation utilities (unit)', () => {
  it('normalizes and validates emails accurately', () => {
    expect(normalizeEmail('  Aarav.Mehta@Company.COM  ')).toBe('aarav.mehta@company.com');
    expect(normalizeEmail(null)).toBe('');
    expect(isValidEmail('team@elymento.ai')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('user@domain')).toBe(false);
    expect(isValidEmail(`${'a'.repeat(250)}@x.com`)).toBe(false);
  });

  it('sanitizes control characters and angle brackets with max length', () => {
    expect(sanitizeText('  <script>Aarav\nMehta</script>  ', 20)).toBe('scriptAaravMehta/scr');
    expect(sanitizeText(12345, 10)).toBe('');
  });

  it('cleans OTP inputs to at most 6 numeric digits', () => {
    expect(cleanOtpDigits('12-ab 34 5678')).toBe('123456');
    expect(cleanOtpDigits(undefined)).toBe('');
  });

  it('derives readable display names from email local parts', () => {
    expect(deriveNameFromEmail('aarav.mehta_ops@apex.in')).toBe('Aarav Mehta Ops');
    expect(deriveNameFromEmail('founder-team@elymento.ai')).toBe('Founder Team');
  });

  it('allows only Ethereal message preview URLs', () => {
    expect(isSafePreviewUrl('https://ethereal.email/message/abc123')).toBe(true);
    expect(isSafePreviewUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePreviewUrl('https://evil.example.com/message/abc')).toBe(false);
  });

  it('validates DemoModal inputs across all failure and success cases', () => {
    expect(
      validateDemoForm({ name: '', company: 'Apex', email: 'a@b.com', phone: '9876543210' })
    ).toBe('Please enter your name and company name.');
    expect(
      validateDemoForm({ name: 'Aarav', company: '', email: 'a@b.com', phone: '9876543210' })
    ).toBe('Please enter your name and company name.');
    expect(
      validateDemoForm({ name: 'Aarav', company: 'Apex', email: 'bad', phone: '9876543210' })
    ).toBe('Please enter a valid work email address.');
    expect(
      validateDemoForm({ name: 'Aarav', company: 'Apex', email: 'a@b.com', phone: '123' })
    ).toBe('Please enter a valid phone number.');
    expect(
      validateDemoForm({ name: 'Aarav', company: 'Apex', email: 'a@b.com', phone: '-------' })
    ).toBe('Please enter a valid phone number.');
    expect(
      validateDemoForm({ name: 'Aarav', company: 'Apex', email: 'a@b.com', phone: '+91 98200 11223' })
    ).toBeNull();
  });

  it('validates ContactPage inputs across all failure and success cases', () => {
    expect(validateContactForm({ fullName: '', email: 'a@b.com', phone: '9876543210' })).toBe(
      'Please enter your full name.'
    );
    expect(validateContactForm({ fullName: 'Aarav', email: 'bad', phone: '9876543210' })).toBe(
      'Please enter a valid email address.'
    );
    expect(validateContactForm({ fullName: 'Aarav', email: 'a@b.com', phone: '999' })).toBe(
      'Please enter a valid phone number.'
    );
    expect(
      validateContactForm({ fullName: 'Aarav', email: 'a@b.com', phone: '9876543210' })
    ).toBeNull();
  });

  it('validates AuthPage signup vs signin rules', () => {
    expect(
      validateAuthForm({ mode: 'signup', fullName: '', companyName: 'Apex', email: 'a@b.com' })
    ).toBe('Please enter your full name.');
    expect(
      validateAuthForm({ mode: 'signup', fullName: 'Aarav', companyName: '', email: 'a@b.com' })
    ).toBe('Please enter your company name.');
    expect(
      validateAuthForm({ mode: 'signin', fullName: '', companyName: '', email: 'bad' })
    ).toBe('Please enter a valid work email address.');
    expect(
      validateAuthForm({ mode: 'signin', fullName: '', companyName: '', email: 'a@b.com' })
    ).toBeNull();
  });
});
