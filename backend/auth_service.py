from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Callable

from .mailer import OtpMailer, OtpMailParams
from .validation import is_valid_email, normalize_email, sanitize_text

OTP_TTL_MS = 5 * 60 * 1000
RESEND_COOLDOWN_MS = 30 * 1000
MAX_VERIFY_ATTEMPTS = 5
MAX_SENDS_PER_WINDOW = 6
MAX_IP_SENDS_PER_WINDOW = 25
MAX_IP_VERIFIES_PER_WINDOW = 40
SEND_WINDOW_MS = 15 * 60 * 1000
SESSION_TTL_MS = 24 * 60 * 60 * 1000
MAX_STORE_ENTRIES = 10_000


def _format_signed_in_date(now_ms: int) -> str:
    dt = datetime.fromtimestamp(now_ms / 1000, tz=timezone.utc)
    return dt.strftime("%-d %b %Y") if hasattr(dt, "strftime") else dt.strftime("%d %b %Y").lstrip("0")


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


class AuthService:
    def __init__(
        self,
        *,
        db: Any,
        mailer: OtpMailer,
        session_secret: bytes | None = None,
        now: Callable[[], int] | None = None,
        generate_otp: Callable[[], str] | None = None,
    ) -> None:
        self.db = db
        self.mailer = mailer
        self.signing_key = session_secret if session_secret else secrets.token_bytes(32)
        self.now = now or (lambda: int(time.time() * 1000))
        self.generate_otp = generate_otp or (lambda: str(secrets.randbelow(900_000) + 100_000))

        self._send_rate_store: dict[str, list[int]] = {}
        self._ip_send_rate_store: dict[str, list[int]] = {}
        self._ip_verify_rate_store: dict[str, list[int]] = {}

    def _prune_expired(self, current_ms: int) -> None:
        self.db["otp_challenges"].delete_many({"expires_at": {"$lt": current_ms}})
        self.db["sessions"].delete_many({"expires_at": {"$lt": current_ms}})
        if len(self._send_rate_store) > MAX_STORE_ENTRIES:
            expired_keys = [
                k for k, arr in self._send_rate_store.items()
                if all(current_ms - ts >= SEND_WINDOW_MS for ts in arr)
            ]
            for k in expired_keys:
                del self._send_rate_store[k]
        if len(self._ip_send_rate_store) > MAX_STORE_ENTRIES:
            self._ip_send_rate_store.clear()
        if len(self._ip_verify_rate_store) > MAX_STORE_ENTRIES:
            self._ip_verify_rate_store.clear()

    def _is_within_ip_limit(
        self,
        store: dict[str, list[int]],
        client_ip: str,
        limit: int,
        current_ms: int,
        record_hit: bool,
    ) -> bool:
        key = sanitize_text(client_ip or "unknown", 64) or "unknown"
        recent = [ts for ts in store.get(key, []) if current_ms - ts < SEND_WINDOW_MS]
        if len(recent) >= limit:
            store[key] = recent
            return False
        if record_hit:
            recent.append(current_ms)
        store[key] = recent
        return True

    def _hash_otp(self, email: str, otp: str) -> bytes:
        return hmac.new(
            self.signing_key,
            f"otp:{email}:{otp}".encode("utf-8"),
            hashlib.sha256,
        ).digest()

    def _sign_session_token(self, session_id: str) -> str:
        sig = _b64url_encode(
            hmac.new(self.signing_key, session_id.encode("utf-8"), hashlib.sha256).digest()
        )
        return f"{session_id}.{sig}"

    def _verify_bearer_token(self, auth_header: str | None) -> tuple[str, dict[str, str]] | None:
        if not auth_header or not auth_header.startswith("Bearer "):
            return None
        token = auth_header[7:].strip()
        if "." not in token:
            return None
        session_id, provided_sig = token.split(".", 1)
        if not session_id or not provided_sig:
            return None

        expected_sig = _b64url_encode(
            hmac.new(self.signing_key, session_id.encode("utf-8"), hashlib.sha256).digest()
        )
        if not hmac.compare_digest(provided_sig.encode("utf-8"), expected_sig.encode("utf-8")):
            return None

        row = self.db["sessions"].find_one({"session_id": session_id})
        if not row:
            return None
        if self.now() > int(row["expires_at"]):
            self.db["sessions"].delete_one({"session_id": session_id})
            return None

        user_row = self.db["users"].find_one({"email": row["email"]})
        if not user_row:
            return None

        return session_id, {
            "fullName": str(row["full_name"]),
            "companyName": str(row["company_name"]),
            "email": str(row["email"]),
            "signedInAt": str(row["signed_in_at"]),
        }

    def request_otp(self, payload: dict[str, Any], client_ip: str = "unknown") -> tuple[int, dict[str, Any]]:
        email = normalize_email(payload.get("email"))
        mode = "signup" if payload.get("mode") == "signup" else "signin"
        full_name = sanitize_text(payload.get("fullName"), 80)
        company_name = sanitize_text(payload.get("companyName"), 100)

        if not is_valid_email(email):
            return 400, {"error": "Please enter a valid work email address."}
        if mode == "signup" and (not full_name or not company_name):
            return 400, {"error": "Please enter both your full name and company name."}

        current_ms = self.now()
        self._prune_expired(current_ms)

        if not self._is_within_ip_limit(
            self._ip_send_rate_store, client_ip, MAX_IP_SENDS_PER_WINDOW, current_ms, False
        ):
            return 429, {"error": "Too many verification requests from this network. Please try again later."}

        known_user = self.db["users"].find_one({"email": email})
        if mode == "signin" and not known_user:
            self._is_within_ip_limit(
                self._ip_send_rate_store, client_ip, MAX_IP_SENDS_PER_WINDOW, current_ms, True
            )
            return 404, {
                "error": "No account found for this email. Please sign up first to create your account."
            }

        if mode == "signup" and known_user:
            self._is_within_ip_limit(
                self._ip_send_rate_store, client_ip, MAX_IP_SENDS_PER_WINDOW, current_ms, True
            )
            return 409, {"error": "An account with this email already exists. Please sign in instead."}

        existing_challenge = self.db["otp_challenges"].find_one({"email": email})
        if existing_challenge and current_ms - int(existing_challenge["last_sent_at"]) < RESEND_COOLDOWN_MS:
            wait_sec = (RESEND_COOLDOWN_MS - (current_ms - int(existing_challenge["last_sent_at"])) + 999) // 1000
            return 429, {
                "error": f"Please wait {wait_sec}s before requesting another code.",
                "retryAfterSeconds": wait_sec,
            }

        recent_sends = [ts for ts in self._send_rate_store.get(email, []) if current_ms - ts < SEND_WINDOW_MS]
        if len(recent_sends) >= MAX_SENDS_PER_WINDOW:
            return 429, {"error": "Too many code requests for this email. Please try again later."}

        otp = self.generate_otp()
        resolved_name = full_name if mode == "signup" else str(known_user["full_name"])
        resolved_company = company_name if mode == "signup" else str(known_user["company_name"])

        try:
            mail_result = self.mailer(
                OtpMailParams(to=email, recipient_name=resolved_name, otp=otp, mode=mode)
            )
        except Exception as err:
            return 503, {
                "error": "Could not send verification email. Configure SMTP_* or RESEND_API_KEY in Render Environment Variables and try again.",
                "detail": str(err),
            }

        expires_at = current_ms + OTP_TTL_MS
        self.db["otp_challenges"].update_one(
            {"email": email},
            {
                "$set": {
                    "email": email,
                    "otp_hash": self._hash_otp(email, otp),
                    "expires_at": expires_at,
                    "expires_at_dt": datetime.fromtimestamp(expires_at / 1000, tz=timezone.utc),
                    "attempts": 0,
                    "last_sent_at": current_ms,
                    "mode": mode,
                    "full_name": resolved_name,
                    "company_name": resolved_company,
                }
            },
            upsert=True,
        )
        recent_sends.append(current_ms)
        self._send_rate_store[email] = recent_sends
        self._is_within_ip_limit(
            self._ip_send_rate_store, client_ip, MAX_IP_SENDS_PER_WINDOW, current_ms, True
        )

        body: dict[str, Any] = {
            "ok": True,
            "delivery": mail_result.delivery,
            "expiresInSeconds": OTP_TTL_MS // 1000,
            "cooldownSeconds": RESEND_COOLDOWN_MS // 1000,
        }
        if mail_result.preview_url:
            body["previewUrl"] = mail_result.preview_url
        return 200, body

    def verify_otp(self, payload: dict[str, Any], client_ip: str = "unknown") -> tuple[int, dict[str, Any]]:
        email = normalize_email(payload.get("email"))
        raw_otp = payload.get("otp")
        otp = "".join(raw_otp.split()) if isinstance(raw_otp, str) else ""

        current_ms = self.now()
        if not self._is_within_ip_limit(
            self._ip_verify_rate_store, client_ip, MAX_IP_VERIFIES_PER_WINDOW, current_ms, True
        ):
            return 429, {"error": "Too many verification attempts from this network. Please try again later."}

        if not is_valid_email(email):
            return 400, {"error": "Invalid email address."}
        if not (len(otp) == 6 and otp.isdigit()):
            return 400, {"error": "Please enter the 6-digit verification code."}

        challenge = self.db["otp_challenges"].find_one({"email": email})
        if not challenge:
            return 400, {"error": "No active verification code found. Please request a new code."}

        if current_ms > int(challenge["expires_at"]):
            self.db["otp_challenges"].delete_one({"email": email})
            return 400, {"error": "Your verification code has expired. Please request a new one."}

        next_attempts = int(challenge.get("attempts", 0)) + 1
        if next_attempts > MAX_VERIFY_ATTEMPTS:
            self.db["otp_challenges"].delete_one({"email": email})
            return 429, {"error": "Too many incorrect attempts. Please request a new verification code."}

        candidate_hash = self._hash_otp(email, otp)
        stored_hash = bytes(challenge["otp_hash"])
        if not hmac.compare_digest(candidate_hash, stored_hash):
            remaining = MAX_VERIFY_ATTEMPTS - next_attempts
            if remaining <= 0:
                self.db["otp_challenges"].delete_one({"email": email})
                return 429, {"error": "Too many incorrect attempts. Please request a new verification code."}
            self.db["otp_challenges"].update_one({"email": email}, {"$inc": {"attempts": 1}})
            suffix = "" if remaining == 1 else "s"
            return 401, {"error": f"Incorrect verification code. {remaining} attempt{suffix} remaining."}

        sanitized_ip = sanitize_text(client_ip or "unknown", 64) or "unknown"
        session_id = secrets.token_hex(24)
        signed_in_at = _format_signed_in_date(current_ms)
        self.db["otp_challenges"].delete_one({"email": email})

        existing_user = self.db["users"].find_one({"email": email})
        if challenge["mode"] == "signup":
            if existing_user:
                return 409, {"error": "An account with this email already exists. Please sign in instead."}
            resolved_profile = {
                "fullName": str(challenge["full_name"]),
                "companyName": str(challenge["company_name"]),
                "email": email,
            }
            self.db["users"].insert_one(
                {
                    "email": email,
                    "full_name": resolved_profile["fullName"],
                    "company_name": resolved_profile["companyName"],
                    "created_at": current_ms,
                    "last_login_at": current_ms,
                }
            )
            self.db["login_events"].insert_one(
                {
                    "email": email,
                    "event_type": "signup",
                    "client_ip": sanitized_ip,
                    "created_at": current_ms,
                }
            )
        else:
            if not existing_user:
                return 404, {
                    "error": "No account found for this email. Please sign up first to create your account."
                }
            self.db["users"].update_one({"email": email}, {"$set": {"last_login_at": current_ms}})
            resolved_profile = {
                "fullName": str(existing_user["full_name"]),
                "companyName": str(existing_user["company_name"]),
                "email": email,
            }
            self.db["login_events"].insert_one(
                {
                    "email": email,
                    "event_type": "signin",
                    "client_ip": sanitized_ip,
                    "created_at": current_ms,
                }
            )

        expires_at = current_ms + SESSION_TTL_MS
        self.db["sessions"].insert_one(
            {
                "session_id": session_id,
                "email": email,
                "full_name": resolved_profile["fullName"],
                "company_name": resolved_profile["companyName"],
                "signed_in_at": signed_in_at,
                "created_at": current_ms,
                "expires_at": expires_at,
                "expires_at_dt": datetime.fromtimestamp(expires_at / 1000, tz=timezone.utc),
            }
        )

        return 200, {
            "ok": True,
            "token": self._sign_session_token(session_id),
            "user": {**resolved_profile, "signedInAt": signed_in_at},
        }

    def get_session(self, auth_header: str | None) -> tuple[int, dict[str, Any]]:
        verified = self._verify_bearer_token(auth_header)
        if not verified:
            return 401, {"error": "Unauthorized session."}
        return 200, {"ok": True, "user": verified[1]}

    def sign_out(self, auth_header: str | None) -> tuple[int, dict[str, Any]]:
        verified = self._verify_bearer_token(auth_header)
        if verified:
            self.db["sessions"].delete_one({"session_id": verified[0]})
        return 200, {"ok": True}
