from __future__ import annotations

import os
import secrets
from dataclasses import dataclass, field


def _parse_cors_origins(raw: str | None) -> list[str]:
    defaults = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
       "https://insights.elymento.ai",
       "https://elymentoinsights.vercel.app",
    ]
    if not raw or not raw.strip():
        return defaults
    parsed = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip() and origin.strip() != "*"]
    return parsed or defaults


@dataclass(frozen=True)
class Settings:
    mongodb_uri: str = field(default_factory=lambda: os.getenv("MONGODB_URI", "").strip())
    mongodb_db_name: str = field(
        default_factory=lambda: os.getenv("MONGODB_DB_NAME", "mongodb").strip() or "mongodb"
    )
    session_secret: bytes = field(
        default_factory=lambda: (
            os.getenv("SESSION_SECRET", "").encode("utf-8")
            if os.getenv("SESSION_SECRET", "").strip()
            else secrets.token_bytes(32)
        )
    )
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_cors_origins(os.getenv("CORS_ORIGINS"))
    )
    is_production: bool = field(
        default_factory=lambda: (
            os.getenv("ENV", "").lower() == "production"
            or os.getenv("NODE_ENV", "").lower() == "production"
            or os.getenv("RENDER", "").lower() == "true"
        )
    )
    resend_api_key: str = field(default_factory=lambda: os.getenv("RESEND_API_KEY", "").strip())
    resend_from: str = field(
        default_factory=lambda: (
            os.getenv("RESEND_FROM", "").strip()
            or os.getenv("SMTP_FROM", "").strip()
            or "Elymento Insights <onboarding@resend.dev>"
        )
    )
    smtp_host: str = field(default_factory=lambda: os.getenv("SMTP_HOST", "").strip())
    smtp_port: int = field(default_factory=lambda: int(os.getenv("SMTP_PORT", "587") or "587"))
    smtp_secure: bool = field(
        default_factory=lambda: os.getenv("SMTP_SECURE", "false").lower() == "true"
    )
    smtp_user: str = field(default_factory=lambda: os.getenv("SMTP_USER", "").strip())
    smtp_pass: str = field(default_factory=lambda: os.getenv("SMTP_PASS", "").strip())
    smtp_from: str = field(default_factory=lambda: os.getenv("SMTP_FROM", "").strip())

    def has_live_email_config(self) -> bool:
        has_resend = bool(self.resend_api_key)
        resolved_host = self.smtp_host or (
            "smtp.gmail.com" if self.smtp_user.lower().endswith("@gmail.com") else ""
        )
        has_smtp = bool(resolved_host and self.smtp_user and self.smtp_pass)
        return has_resend or has_smtp


def load_settings() -> Settings:
    return Settings()
