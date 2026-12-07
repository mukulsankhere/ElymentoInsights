from __future__ import annotations

import re
from typing import Any

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
CONTROL_OR_ANGLE_REGEX = re.compile(r"[\x00-\x1f\x7f<>]")
NON_DIGIT_REGEX = re.compile(r"\D+")


def sanitize_text(val: Any, max_len: int) -> str:
    if not isinstance(val, str):
        return ""
    cleaned = CONTROL_OR_ANGLE_REGEX.sub("", val).strip()
    return cleaned[:max_len]


def normalize_email(raw: Any) -> str:
    if not isinstance(raw, str):
        return ""
    return raw.strip().lower()


def is_valid_email(email: str) -> bool:
    normalized = email.strip()
    return 0 < len(normalized) <= 254 and bool(EMAIL_REGEX.match(normalized))


def clean_otp_digits(raw: Any) -> str:
    if not isinstance(raw, str):
        return ""
    return NON_DIGIT_REGEX.sub("", raw)[:6]


def is_safe_preview_url(url: Any) -> bool:
    return isinstance(url, str) and url.startswith("https://ethereal.email/message/")


def validate_demo_form(name: str, company: str, email: str, phone: str) -> str | None:
    if not name.strip() or not company.strip():
        return "Please enter your name and company name."
    if not is_valid_email(email):
        return "Please enter a valid work email address."
    phone_digits = NON_DIGIT_REGEX.sub("", phone)
    if len(phone.strip()) < 7 or len(phone_digits) < 7:
        return "Please enter a valid phone number."
    return None


def validate_contact_form(full_name: str, email: str, phone: str) -> str | None:
    if not full_name.strip():
        return "Please enter your full name."
    if not is_valid_email(email):
        return "Please enter a valid email address."
    phone_digits = NON_DIGIT_REGEX.sub("", phone)
    if len(phone.strip()) < 7 or len(phone_digits) < 7:
        return "Please enter a valid phone number."
    return None
