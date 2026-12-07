from __future__ import annotations

import copy
import unittest
from typing import Any

from backend.auth_service import (
    MAX_VERIFY_ATTEMPTS,
    OTP_TTL_MS,
    RESEND_COOLDOWN_MS,
    AuthService,
)
from backend.leads_service import MAX_LEADS_PER_IP_WINDOW, LeadsService
from backend.mailer import OtpMailParams, OtpMailResult, build_otp_email_content
from backend.validation import clean_otp_digits, is_safe_preview_url, normalize_email, sanitize_text


class InMemoryCursor:
    def __init__(self, docs: list[dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int = 1) -> "InMemoryCursor":
        self._docs.sort(key=lambda d: d.get(field, ""), reverse=(direction < 0))
        return self

    def __iter__(self):
        return iter(self._docs)


class InMemoryCollection:
    def __init__(self) -> None:
        self.docs: list[dict[str, Any]] = []

    def create_index(self, *args: Any, **kwargs: Any) -> None:
        return None

    def _matches(self, doc: dict[str, Any], filt: dict[str, Any]) -> bool:
        for k, v in filt.items():
            if k == "$or":
                if not any(self._matches(doc, sub) for sub in v):
                    return False
            elif isinstance(v, dict) and "$lt" in v:
                if not (doc.get(k, 0) < v["$lt"]):
                    return False
            elif doc.get(k) != v:
                return False
        return True

    def find_one(self, filt: dict[str, Any]) -> dict[str, Any] | None:
        for doc in self.docs:
            if self._matches(doc, filt):
                return copy.deepcopy(doc)
        return None

    def find(self, filt: dict[str, Any] | None = None) -> InMemoryCursor:
        filt = filt or {}
        matched = [copy.deepcopy(d) for d in self.docs if self._matches(d, filt)]
        return InMemoryCursor(matched)

    def insert_one(self, doc: dict[str, Any]) -> None:
        self.docs.append(copy.deepcopy(doc))

    def update_one(self, filt: dict[str, Any], update: dict[str, Any], upsert: bool = False) -> None:
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, filt):
                updated = copy.deepcopy(doc)
                if "$set" in update:
                    updated.update(copy.deepcopy(update["$set"]))
                if "$inc" in update:
                    for k, delta in update["$inc"].items():
                        updated[k] = updated.get(k, 0) + delta
                self.docs[idx] = updated
                return
        if upsert:
            new_doc = copy.deepcopy(filt)
            if "$set" in update:
                new_doc.update(copy.deepcopy(update["$set"]))
            self.docs.append(new_doc)

    def delete_one(self, filt: dict[str, Any]) -> None:
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, filt):
                self.docs.pop(idx)
                return

    def delete_many(self, filt: dict[str, Any]) -> None:
        self.docs = [d for d in self.docs if not self._matches(d, filt)]


class InMemoryMongoDb:
    def __init__(self) -> None:
        self._collections: dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection()
        return self._collections[name]

    def command(self, name: str) -> dict[str, Any]:
        return {"ok": 1}


class BackendServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = InMemoryMongoDb()
        self.now_ms = 1_750_000_000_000
        self.sent_mails: list[OtpMailParams] = []

        def fake_mailer(params: OtpMailParams) -> OtpMailResult:
            self.sent_mails.append(params)
            return OtpMailResult(
                delivery="test-inbox",
                preview_url="https://ethereal.email/message/test-otp",
            )

        self.auth = AuthService(
            db=self.db,
            mailer=fake_mailer,
            session_secret=b"test-session-signing-secret-32b!",
            now=lambda: self.now_ms,
            generate_otp=lambda: "739104",
        )
        self.leads = LeadsService(db=self.db, now=lambda: self.now_ms)

    def test_validation_and_email_escaping(self) -> None:
        self.assertEqual(normalize_email("  Alice@Company.IN "), "alice@company.in")
        self.assertEqual(sanitize_text("<script>alert(1)</script>Hi\x00", 40), "scriptalert(1)/scriptHi")
        self.assertEqual(clean_otp_digits("12ab345678"), "123456")
        self.assertTrue(is_safe_preview_url("https://ethereal.email/message/abc"))
        self.assertFalse(is_safe_preview_url("javascript:alert(1)"))

        email_content = build_otp_email_content('<img src=x onerror="alert(1)">', "123456", "signup")
        self.assertNotIn("<img", email_content["html"])
        self.assertIn("&lt;img", email_content["html"])

    def test_signup_signin_cooldown_lockout_and_session_lifecycle(self) -> None:
        # Unregistered sign-in returns 404
        status, body = self.auth.request_otp({"email": "new@corp.in", "mode": "signin"}, "1.2.3.4")
        self.assertEqual(status, 404)

        # Sign up sends OTP
        status, body = self.auth.request_otp(
            {"email": "new@corp.in", "mode": "signup", "fullName": "Aarav Mehta", "companyName": "Apex"},
            "1.2.3.4",
        )
        self.assertEqual(status, 200)
        self.assertTrue(body["ok"])
        self.assertEqual(len(self.sent_mails), 1)

        # Immediate resend hits cooldown
        status, _ = self.auth.request_otp(
            {"email": "new@corp.in", "mode": "signup", "fullName": "Aarav Mehta", "companyName": "Apex"},
            "1.2.3.4",
        )
        self.assertEqual(status, 429)

        # Wrong OTP increments attempts and locks after MAX_VERIFY_ATTEMPTS
        for idx in range(MAX_VERIFY_ATTEMPTS - 1):
            st, _ = self.auth.verify_otp({"email": "new@corp.in", "otp": "000000"}, "1.2.3.4")
            self.assertEqual(st, 401, f"Expected 401 on attempt {idx + 1}")
        st, _ = self.auth.verify_otp({"email": "new@corp.in", "otp": "000000"}, "1.2.3.4")
        self.assertEqual(st, 429)

        # After cooldown, request fresh OTP and verify cleanly
        self.now_ms += RESEND_COOLDOWN_MS + 1000
        status, _ = self.auth.request_otp(
            {"email": "new@corp.in", "mode": "signup", "fullName": "Aarav Mehta", "companyName": "Apex"},
            "1.2.3.4",
        )
        self.assertEqual(status, 200)
        status, verify_body = self.auth.verify_otp({"email": "new@corp.in", "otp": "739104"}, "1.2.3.4")
        self.assertEqual(status, 200)
        token = verify_body["token"]

        # Duplicate sign up blocked with 409
        status, _ = self.auth.request_otp(
            {"email": "new@corp.in", "mode": "signup", "fullName": "Aarav Mehta", "companyName": "Apex"},
            "1.2.3.4",
        )
        self.assertEqual(status, 409)

        # Session validation & signout
        status, me_body = self.auth.get_session(f"Bearer {token}")
        self.assertEqual(status, 200)
        self.assertEqual(me_body["user"]["email"], "new@corp.in")

        # Tampered token rejected
        tampered = token[:-1] + ("A" if token[-1] != "A" else "B")
        status, _ = self.auth.get_session(f"Bearer {tampered}")
        self.assertEqual(status, 401)

        self.auth.sign_out(f"Bearer {token}")
        status, _ = self.auth.get_session(f"Bearer {token}")
        self.assertEqual(status, 401)

    def test_otp_expiration(self) -> None:
        self.auth.request_otp(
            {"email": "exp@corp.in", "mode": "signup", "fullName": "Exp User", "companyName": "Corp"},
            "2.2.2.2",
        )
        self.now_ms += OTP_TTL_MS + 1
        status, body = self.auth.verify_otp({"email": "exp@corp.in", "otp": "739104"}, "2.2.2.2")
        self.assertEqual(status, 400)
        self.assertIn("expired", body["error"].lower())

    def test_leads_demo_storage_isolation_and_rate_limits(self) -> None:
        status, demo_body = self.leads.submit_demo(
            {
                "name": "Mukul Sankhere",
                "company": "Meridian Distributors",
                "email": "mukulgurjar070@gmail.com",
                "phone": "8574574734",
                "erp": "Tally",
                "teamSize": "50–250 Distributors",
            },
            "5.5.5.5",
            authenticated_user_email="owner@meridian.in",
        )
        self.assertEqual(status, 200)
        self.assertTrue(demo_body["referenceId"].startswith("DEM-"))

        owner_demos = self.leads.list_demo_requests("owner@meridian.in")
        self.assertEqual(len(owner_demos), 1)
        self.assertEqual(self.leads.list_demo_requests("other@meridian.in"), [])

        # Contact submission + rate limiting
        for _ in range(MAX_LEADS_PER_IP_WINDOW - 1):
            st, _ = self.leads.submit_contact(
                {"fullName": "Test", "email": "t@corp.in", "phone": "9876543210"},
                "5.5.5.5",
            )
            self.assertEqual(st, 200)
        st, _ = self.leads.submit_contact(
            {"fullName": "Test", "email": "t@corp.in", "phone": "9876543210"},
            "5.5.5.5",
        )
        self.assertEqual(st, 429)


if __name__ == "__main__":
    unittest.main()
