from __future__ import annotations

import secrets
import time
from datetime import datetime, timezone
from typing import Any, Callable

from .validation import (
    is_valid_email,
    normalize_email,
    sanitize_text,
    validate_contact_form,
    validate_demo_form,
)

LEAD_RATE_WINDOW_MS = 15 * 60 * 1000
MAX_LEADS_PER_IP_WINDOW = 15
ALLOWED_ERPS = {"Tally", "Busy", "SAP", "Zoho", "Other"}
ALLOWED_SCALES = {
    "15–50 Distributors",
    "50–250 Distributors",
    "250+ Distributors",
}


class LeadsService:
    def __init__(self, *, db: Any, now: Callable[[], int] | None = None) -> None:
        self.db = db
        self.now = now or (lambda: int(time.time() * 1000))
        self._ip_rate_store: dict[str, list[int]] = {}

    def _check_and_record_rate_limit(self, client_ip: str) -> bool:
        current_ms = self.now()
        key = sanitize_text(client_ip or "unknown", 64) or "unknown"
        recent = [ts for ts in self._ip_rate_store.get(key, []) if current_ms - ts < LEAD_RATE_WINDOW_MS]
        if len(recent) >= MAX_LEADS_PER_IP_WINDOW:
            self._ip_rate_store[key] = recent
            return False
        recent.append(current_ms)
        self._ip_rate_store[key] = recent
        if len(self._ip_rate_store) > 5000:
            expired = [
                ip for ip, timestamps in self._ip_rate_store.items()
                if all(current_ms - ts >= LEAD_RATE_WINDOW_MS for ts in timestamps)
            ]
            for ip in expired:
                del self._ip_rate_store[ip]
        return True

    def _iso_now(self) -> str:
        return (
            datetime.fromtimestamp(self.now() / 1000, tz=timezone.utc)
            .isoformat()
            .replace("+00:00", "Z")
        )

    def submit_contact(self, payload: dict[str, Any], client_ip: str = "unknown") -> tuple[int, dict[str, Any]]:
        if not self._check_and_record_rate_limit(client_ip):
            return 429, {"error": "Too many inquiries submitted. Please try again shortly."}

        full_name = sanitize_text(payload.get("fullName"), 80)
        email = normalize_email(payload.get("email"))
        phone = sanitize_text(payload.get("phone"), 24)
        message = sanitize_text(payload.get("message"), 1000)

        err = validate_contact_form(full_name, email, phone)
        if err or not is_valid_email(email):
            return 400, {"error": err or "Please enter a valid email address."}

        ref_id = f"CNT-{secrets.token_hex(4).upper()}"
        created_at = self._iso_now()
        self.db["leads"].insert_one(
            {
                "id": ref_id,
                "type": "contact",
                "name": full_name,
                "email": email,
                "phone": phone,
                "message": message or None,
                "created_at": created_at,
            }
        )
        return 200, {"ok": True, "referenceId": ref_id, "receivedAt": created_at}

    def submit_demo(
        self,
        payload: dict[str, Any],
        client_ip: str = "unknown",
        authenticated_user_email: str | None = None,
    ) -> tuple[int, dict[str, Any]]:
        if not self._check_and_record_rate_limit(client_ip):
            return 429, {"error": "Too many demo requests submitted. Please try again shortly."}

        name = sanitize_text(payload.get("name"), 80)
        company = sanitize_text(payload.get("company"), 100)
        email = normalize_email(payload.get("email"))
        phone = sanitize_text(payload.get("phone"), 24)
        raw_erp = sanitize_text(payload.get("erp"), 32)
        raw_scale = sanitize_text(payload.get("teamSize"), 40)
        focus = sanitize_text(payload.get("focus"), 80)
        normalized_user_email = normalize_email(authenticated_user_email) if authenticated_user_email else None

        err = validate_demo_form(name, company, email, phone)
        if err or not is_valid_email(email):
            return 400, {"error": err or "Please enter a valid work email address."}

        erp = raw_erp if raw_erp in ALLOWED_ERPS else "Tally"
        team_size = raw_scale if raw_scale in ALLOWED_SCALES else "15–50 Distributors"
        ref_id = f"DEM-{secrets.token_hex(4).upper()}"
        created_at = self._iso_now()

        demo_doc = {
            "id": ref_id,
            "name": name,
            "company": company,
            "email": email,
            "phone": phone,
            "erp": erp,
            "team_size": team_size,
            "focus": focus or None,
            "status": "confirmed",
            "user_email": normalized_user_email,
            "created_at": created_at,
        }
        self.db["demo_requests"].insert_one(dict(demo_doc))
        self.db["leads"].insert_one(
            {
                "id": ref_id,
                "type": "demo",
                "name": name,
                "email": email,
                "phone": phone,
                "company": company,
                "erp": erp,
                "team_size": team_size,
                "focus": focus or None,
                "message": None,
                "created_at": created_at,
            }
        )

        return 200, {
            "ok": True,
            "referenceId": ref_id,
            "receivedAt": created_at,
            "demoRequest": {
                "id": ref_id,
                "company": company,
                "erp": erp,
                "teamSize": team_size,
                "focus": focus or None,
                "status": "confirmed",
                "createdAt": created_at,
            },
        }

    def list_demo_requests(self, user_email: str) -> list[dict[str, Any]]:
        normalized = normalize_email(user_email)
        if not normalized:
            return []
        cursor = self.db["demo_requests"].find(
            {"$or": [{"email": normalized}, {"user_email": normalized}]}
        ).sort("created_at", -1)

        results: list[dict[str, Any]] = []
        for row in cursor:
            results.append(
                {
                    "id": str(row["id"]),
                    "name": str(row["name"]),
                    "company": str(row["company"]),
                    "email": str(row["email"]),
                    "phone": str(row["phone"]),
                    "erp": str(row["erp"]),
                    "teamSize": str(row["team_size"]),
                    "focus": row.get("focus"),
                    "status": str(row.get("status", "confirmed")),
                    "userEmail": row.get("user_email"),
                    "createdAt": str(row["created_at"]),
                }
            )
        return results
