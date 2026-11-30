# Security Summary

**Reviewed Files**: 30
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Missing IP-Level Rate Limiting | `server/authService.ts` | 196, 287 | OTP send and verify calls were throttled only per email address, allowing a single client IP to flood requests across distinct addresses. | Medium | Fixed | Added sliding-window IP rate limits (`MAX_IP_SENDS_PER_WINDOW` and `MAX_IP_VERIFIES_PER_WINDOW`) keyed by `req.ip`. |
| Unbounded In-Memory Auth Stores | `server/authService.ts` | 80 | Expired OTP challenges, sessions, and rate-limit records remained in maps until specifically queried. | Medium | Fixed | Added `pruneExpired()` cleanup for expired OTPs, sessions, and aged rate-limit entries capped at `MAX_STORE_ENTRIES`. |
| Mail Header Injection & Timeouts | `server/mailer.ts` | 94, 123, 147 | Outbound mailer inputs lacked explicit CR/LF newline checks and Resend/SMTP transports had no network timeout bounds. | Medium | Fixed | Added `hasCrlf()` guards blocking `\r`/`\n` on recipient, sender, and OTP values plus `AbortSignal.timeout(10000)` and SMTP socket timeouts. |
| API Headers & JSON Error Boundary | `server/app.ts` | 29, 86 | API routes lacked `Cache-Control: no-store` and browser hardening headers, and malformed JSON or oversized payloads fell through to Express's default HTML error page. | Medium | Fixed | Added `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `/api` `no-store` caching headers, and a JSON error handler for `400`, `413`, and `500` responses. |
| Server-Side Lead Validation & Throttling | `server/leadsService.ts` | 35 | Contact and Demo forms resolved only in client state without server validation, enum allowlisting, or submission rate limits. | Medium | Fixed | Added `POST /api/contact` and `POST /api/demo` backed by `createLeadsService` with field validation, sanitization, `erp`/`teamSize` allowlisting, and per-IP `429` throttling. |
| Residual User Inputs After Sign-Out | `src/components/AuthPage.tsx` | 98 | Signing out left the prior user's entered name, company, and email in component input state. | Low | Fixed | Added a `justSignedOut` effect resetting form fields, OTP input, errors, and step state immediately upon sign-out. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| OTP Hashing & Single-Use Lifecycle | `server/authService.ts` | 6-digit OTPs are hashed with HMAC-SHA256 using an ephemeral key, compared with `crypto.timingSafeEqual`, capped at 5 attempts, expire in 5 minutes, and are deleted on verification. |
| Signed Session Tokens & Revocation | `server/authService.ts` | 24-byte random session IDs are HMAC-signed (`id.signature`), verified in constant time, expire after 24 hours, and are invalidated on `POST /api/auth/signout`. |
| XSS & Preview Link Protection | `server/mailer.ts`, `src/lib/validation.ts` | Email HTML escapes `&`, `<`, `>`, `"`, `'` via `escapeHtml()`, `sanitizeText()` strips angle brackets and control characters, and `isSafePreviewUrl()` accepts only `https://ethereal.email/message/*` URLs. |
| Server-Only Secrets & Error Redaction | `server/app.ts`, `.env.example` | Mail credentials (`RESEND_API_KEY`, `SMTP_PASS`) and `SESSION_SECRET` remain server-side, `X-Powered-By` is suppressed, and production `503` responses redact internal error details. |

## PoC Verification

### Mail Header CR/LF Injection Guard
#### Summary
| Field | Value |
|---|---|
| Issue Type | Email Header Parameter Injection |
| Impact | Medium |
| Affected File | `server/mailer.ts:94` |
| Test Scenario | `sendOtpEmail({ to: 'victim@apex.in\r\nBcc: attacker@evil.com', recipientName: 'Victim', otp: '123456', mode: 'signin' })` |

#### How It Was Fixed
Before constructing the email transport request, `sendOtpEmail` inspects `to`, `otp`, and configured `fromAddr` strings with `hasCrlf()` and aborts immediately if any carriage return or line feed is present.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Test payload enters `sendOtpEmail()` in `server/mailer.ts` | Reaches entry guard |
| 2 | `hasCrlf(params.to)` at `server/mailer.ts:94` matches `\r\n` | Guard returns `true` |
| 3 | Throws `Error('Invalid email header parameters.')` before Resend or SMTP transport is invoked | **Handled Safely** |

#### Conclusion
**Fix Verified** - Multi-line header injection values are rejected before reaching any external mail transport.

---

### Per-IP Cross-Account OTP Flooding
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Network-Level Rate Limit |
| Impact | Medium |
| Affected File | `server/authService.ts:196` |
| Test Scenario | 26 `POST /api/auth/send-otp` calls from `203.0.113.99` targeting `user0@example.com` through `user25@example.com` |

#### How It Was Fixed
`server/app.ts` enables `trust proxy` and forwards `req.ip` into `authService.requestOtp` and `authService.verifyOtp`, where `isWithinIpLimit()` enforces sliding 15-minute IP windows independent of email address rotation.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Requests arrive at `POST /api/auth/send-otp` (`server/app.ts:48`) | Forwarded with `req.ip` |
| 2 | First 25 requests pass `isWithinIpLimit(ipSendRateStore, clientIp, 25, ...)` (`server/authService.ts:196`) | Dispatched normally |
| 3 | 26th request from the same IP exceeds `MAX_IP_SENDS_PER_WINDOW` and returns HTTP `429` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Rotating email addresses from a single client IP no longer bypasses OTP dispatch or verification rate limits.

---

### Tampered Enum & Malformed JSON Handling on Lead Endpoints
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Input / Unhandled JSON Parser Error |
| Impact | Medium |
| Affected File | `server/app.ts:86`, `server/leadsService.ts:151` |
| Test Scenario | `POST /api/contact` with broken JSON `'{"email": "broken-json'` and `POST /api/demo` with `erp: 'ArbitraryUnlistedERP'` |

#### How It Was Fixed
Express middleware catches JSON syntax and payload-limit errors to return sanitized JSON `400`/`413` responses, while `createLeadsService.submitDemo()` validates required fields, strips control characters/angle brackets, and falls back unlisted `erp` or `teamSize` selections to strict allowlisted values.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Broken JSON reaches `express.json({ limit: '16kb' })` (`server/app.ts:42`) | Parser throws `SyntaxError` |
| 2 | `/api` error middleware (`server/app.ts:86`) intercepts `entity.parse.failed` | Returns JSON `400` without stack trace |
| 3 | Unlisted `erp` on `POST /api/demo` hits `ALLOWED_ERPS.has(rawErp)` (`server/leadsService.ts:151`) | Normalized to `'Tally'` |

#### Conclusion
**Fix Verified** - Malformed payloads fail cleanly in JSON format with security headers intact, and stored demo leads accept only allowlisted options.
