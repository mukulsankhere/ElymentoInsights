from __future__ import annotations

import html
import json
import smtplib
import ssl
import urllib.error
import urllib.request
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Callable

from .config import Settings
from .validation import is_safe_preview_url

SMTP_TIMEOUT_SECONDS = 10


@dataclass(frozen=True)
class OtpMailParams:
    to: str
    recipient_name: str
    otp: str
    mode: str  # "signin" | "signup"


@dataclass(frozen=True)
class OtpMailResult:
    delivery: str  # "email" | "test-inbox"
    preview_url: str | None = None


OtpMailer = Callable[[OtpMailParams], OtpMailResult]

_cached_ethereal_account: dict[str, object] | None = None


def _has_crlf(value: str) -> bool:
    return "\r" in value or "\n" in value


def build_otp_email_content(recipient_name: str, otp: str, mode: str) -> dict[str, str]:
    action_label = "Verify Your Email" if mode == "signup" else "Your Sign-In Code"
    subject = f"{otp} — Elymento Insights Verification Code"
    safe_name = html.escape(recipient_name or "there", quote=True)
    safe_otp = html.escape(otp, quote=True)

    text = "\n".join(
        [
            f"Hi {recipient_name or 'there'},",
            "",
            f"Your Elymento Insights verification code is: {otp}",
            "",
            "This one-time code expires in 5 minutes and can only be used once.",
            "If you did not request this code, you can safely ignore this email.",
        ]
    )

    body_html = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#DCE7FA; padding:32px 16px; color:#091B46;">
      <div style="max-width:480px; margin:0 auto; background:#FFFFFF; border-radius:16px; padding:32px; border:1px solid #C2D4F6;">
        <div style="font-size:12px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:#2865B0;">
          ELYMENTO INSIGHTS
        </div>
        <h1 style="font-size:22px; font-weight:700; color:#091B46; margin:10px 0 8px;">
          {action_label}
        </h1>
        <p style="font-size:14px; line-height:1.6; color:#4E5E7A; margin:0 0 20px;">
          Hi {safe_name}, use the one-time verification code below to complete your sign in. It expires in 5 minutes.
        </p>
        <div style="background:#F2F6FE; border:1px solid #AEC7F3; border-radius:12px; padding:18px; text-align:center; margin-bottom:20px;">
          <span style="font-size:30px; font-weight:700; letter-spacing:0.28em; color:#091B46; font-family:monospace;">
            {safe_otp}
          </span>
        </div>
        <p style="font-size:12px; line-height:1.5; color:#5C6B84; margin:0;">
          For your security, never share this code with anyone. If you did not request this email, please ignore it.
        </p>
      </div>
    </div>
    """

    return {"subject": subject, "text": text, "html": body_html}


def _send_via_smtp(
    *,
    host: str,
    port: int,
    secure: bool,
    username: str,
    password: str,
    from_addr: str,
    to_addr: str,
    subject: str,
    text: str,
    body_html: str,
) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_addr
    msg["To"] = to_addr
    msg.set_content(text)
    msg.add_alternative(body_html, subtype="html")

    context = ssl.create_default_context()
    if secure:
        with smtplib.SMTP_SSL(host, port, timeout=SMTP_TIMEOUT_SECONDS, context=context) as server:
            server.login(username, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=SMTP_TIMEOUT_SECONDS) as server:
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
            server.login(username, password)
            server.send_message(msg)


def create_mailer(settings: Settings) -> OtpMailer:
    def send_otp_email(params: OtpMailParams) -> OtpMailResult:
        if _has_crlf(params.to) or _has_crlf(params.otp):
            raise ValueError("Invalid email header parameters.")

        content = build_otp_email_content(params.recipient_name, params.otp, params.mode)

        if settings.resend_api_key:
            from_addr = settings.resend_from
            if _has_crlf(from_addr):
                raise ValueError("Invalid sender configuration.")

            payload = json.dumps(
                {
                    "from": from_addr,
                    "to": [params.to],
                    "subject": content["subject"],
                    "text": content["text"],
                    "html": content["html"],
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=payload,
                method="POST",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
            )
            try:
                with urllib.request.urlopen(req, timeout=SMTP_TIMEOUT_SECONDS) as resp:
                    if resp.status < 200 or resp.status >= 300:
                        raise RuntimeError(f"Email provider rejected request ({resp.status}).")
            except urllib.error.HTTPError as err:
                err_body = err.read(140).decode("utf-8", errors="ignore")
                raise RuntimeError(f"Email provider rejected request ({err.code}): {err_body}") from err
            return OtpMailResult(delivery="email")

        smtp_host = settings.smtp_host or (
            "smtp.gmail.com" if settings.smtp_user.lower().endswith("@gmail.com") else ""
        )
        if smtp_host and settings.smtp_user and settings.smtp_pass:
            from_addr = settings.smtp_from or f"Elymento Insights <{settings.smtp_user}>"
            if _has_crlf(from_addr):
                raise ValueError("Invalid sender configuration.")

            _send_via_smtp(
                host=smtp_host,
                port=settings.smtp_port,
                secure=settings.smtp_secure or settings.smtp_port == 465,
                username=settings.smtp_user,
                password=settings.smtp_pass,
                from_addr=from_addr,
                to_addr=params.to,
                subject=content["subject"],
                text=content["text"],
                body_html=content["html"],
            )
            return OtpMailResult(delivery="email")

        global _cached_ethereal_account
        if _cached_ethereal_account is None:
            eth_req = urllib.request.Request(
                "https://api.nodemailer.com/user",
                data=b'{"requestor":"elymento-insights","version":"1.0"}',
                method="POST",
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(eth_req, timeout=SMTP_TIMEOUT_SECONDS) as eth_resp:
                _cached_ethereal_account = json.loads(eth_resp.read().decode("utf-8"))

        smtp_info = _cached_ethereal_account.get("smtp", {})
        if not isinstance(smtp_info, dict):
            raise RuntimeError("Could not initialize test email inbox.")

        eth_user = str(_cached_ethereal_account.get("user", ""))
        eth_pass = str(_cached_ethereal_account.get("pass", ""))
        _send_via_smtp(
            host=str(smtp_info.get("host", "smtp.ethereal.email")),
            port=int(smtp_info.get("port", 587)),
            secure=bool(smtp_info.get("secure", False)),
            username=eth_user,
            password=eth_pass,
            from_addr=f'"Elymento Insights" <{eth_user}>',
            to_addr=params.to,
            subject=content["subject"],
            text=content["text"],
            body_html=content["html"],
        )
        raw_web = _cached_ethereal_account.get("web")
        preview_url = str(raw_web) if is_safe_preview_url(raw_web) else None
        return OtpMailResult(delivery="test-inbox", preview_url=preview_url)

    return send_otp_email
