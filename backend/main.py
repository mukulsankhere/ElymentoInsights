
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .routes.customers import router as customers_router

from .auth_service import AuthService
from .config import Settings, load_settings
from .db import MongoDatabaseUnavailableError, create_mongo_database
from .leads_service import LeadsService
from .mailer import OtpMailer, create_mailer


load_dotenv()

MAX_JSON_BODY_BYTES = 16 * 1024


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get(
        "x-forwarded-for", ""
    ).split(",")[0].strip()

    if forwarded:
        return forwarded

    return request.client.host if request.client else "unknown"


async def _parse_json_body(request: Request) -> dict[str, Any]:
    raw = await request.body()

    if len(raw) > MAX_JSON_BODY_BYTES:
        raise OverflowError("Request payload too large.")

    if not raw:
        return {}

    import json

    parsed = json.loads(raw.decode("utf-8"))

    if not isinstance(parsed, dict):
        raise ValueError("Invalid JSON request body.")

    return parsed


def create_app(
    *,
    settings: Settings | None = None,
    db: Any | None = None,
    mailer: OtpMailer | None = None,
) -> FastAPI:

    resolved_settings = settings or load_settings()

    @asynccontextmanager
    async def lifespan(fastapi_app: FastAPI):
        mongo_client = None

        if db is not None:
            resolved_db = db

        elif resolved_settings.mongodb_uri:
            mongo_client, resolved_db = create_mongo_database(
                resolved_settings
            )

        else:
            resolved_db = None

        resolved_mailer = mailer or create_mailer(
            resolved_settings
        )

        fastapi_app.state.db = resolved_db

        fastapi_app.state.auth_service = (
            AuthService(
                db=resolved_db,
                mailer=resolved_mailer,
                session_secret=resolved_settings.session_secret,
            )
            if resolved_db is not None
            else None
        )

        fastapi_app.state.leads_service = (
            LeadsService(db=resolved_db)
            if resolved_db is not None
            else None
        )

        try:
            yield

        finally:
            pass

    # Create the main FastAPI application
    app = FastAPI(
        title="Elymento Insights API",
        docs_url=None,
        redoc_url=None,
        lifespan=lifespan,
    )

    # Register Customers API router
    app.include_router(customers_router)

    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=False,
        allow_methods=[
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ],
        allow_headers=[
            "Authorization",
            "Content-Type",
        ],
    )

    # Security headers
    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"

        response.headers["Referrer-Policy"] = (
            "strict-origin-when-cross-origin"
        )

        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )

        if request.url.path.startswith("/api"):
            response.headers["Cache-Control"] = "no-store"
            response.headers["Pragma"] = "no-cache"

        return response

    # Verify required services are available
    def _require_services() -> tuple[AuthService, LeadsService]:
        auth_svc = getattr(app.state, "auth_service", None)

        leads_svc = getattr(app.state, "leads_service", None)

        if auth_svc is None or leads_svc is None:
            raise MongoDatabaseUnavailableError(
                "MongoDB connection is not configured. "
                "Set MONGODB_URI in your environment variables."
            )

        return auth_svc, leads_svc

    # Health check
    @app.get("/api/health")
    def health():
        active_db = getattr(app.state, "db", None)

        if active_db is None:
            return JSONResponse(
                status_code=503,
                content={
                    "ok": False,
                    "database": resolved_settings.mongodb_db_name,
                    "connected": False,
                },
            )

        try:
            active_db.command("ping")

            return {
                "ok": True,
                "database": resolved_settings.mongodb_db_name,
                "connected": True,
            }

        except Exception:
            return JSONResponse(
                status_code=503,
                content={
                    "ok": False,
                    "database": resolved_settings.mongodb_db_name,
                    "connected": False,
                },
            )

    # Authentication configuration status
    @app.get("/api/auth/config-status")
    def auth_config_status():
        return {
            "emailConfigured": (
                resolved_settings.has_live_email_config()
            )
        }

    # Send OTP
    @app.post("/api/auth/send-otp")
    async def send_otp(request: Request):
        try:
            body = await _parse_json_body(request)

        except OverflowError:
            return JSONResponse(
                status_code=413,
                content={
                    "error": "Request payload too large."
                },
            )

        except Exception:
            return JSONResponse(
                status_code=400,
                content={
                    "error": "Invalid JSON request body."
                },
            )

        try:
            auth_svc, _ = _require_services()

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        status_code, res_body = auth_svc.request_otp(
            body,
            _client_ip(request),
        )

        if (
            status_code == 503
            and resolved_settings.is_production
        ):
            res_body = {
                k: v
                for k, v in res_body.items()
                if k != "detail"
            }

        return JSONResponse(
            status_code=status_code,
            content=res_body,
        )

    # Verify OTP
    @app.post("/api/auth/verify-otp")
    async def verify_otp(request: Request):
        try:
            body = await _parse_json_body(request)

        except OverflowError:
            return JSONResponse(
                status_code=413,
                content={
                    "error": "Request payload too large."
                },
            )

        except Exception:
            return JSONResponse(
                status_code=400,
                content={
                    "error": "Invalid JSON request body."
                },
            )

        try:
            auth_svc, _ = _require_services()

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        status_code, res_body = auth_svc.verify_otp(body)

        return JSONResponse(
            status_code=status_code,
            content=res_body,
        )

    # Current authenticated user
    @app.get("/api/auth/me")
    def auth_me(request: Request):
        try:
            auth_svc, _ = _require_services()

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        status_code, res_body = auth_svc.get_session(
            request.headers.get("authorization")
        )

        return JSONResponse(
            status_code=status_code,
            content=res_body,
        )

    # Sign out
    @app.post("/api/auth/signout")
    def auth_signout(request: Request):
        try:
            auth_svc, _ = _require_services()

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        status_code, res_body = auth_svc.sign_out(
            request.headers.get("authorization")
        )

        return JSONResponse(
            status_code=status_code,
            content=res_body,
        )

    # Contact form
    @app.post("/api/contact")
    async def submit_contact(request: Request):
        try:
            body = await _parse_json_body(request)

        except OverflowError:
            return JSONResponse(
                status_code=413,
                content={
                    "error": "Request payload too large."
                },
            )

        except Exception:
            return JSONResponse(
                status_code=400,
                content={
                    "error": "Invalid JSON request body."
                },
            )

        try:
            _, leads_svc = _require_services()

            status_code, res_body = leads_svc.submit_contact(
                body,
                _client_ip(request),
            )

            return JSONResponse(
                status_code=status_code,
                content=res_body,
            )

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        except Exception:
            return JSONResponse(
                status_code=500,
                content={
                    "error": (
                        "Could not save inquiry right now. "
                        "Please try again."
                    )
                },
            )

    # Demo request submission
    @app.post("/api/demo")
    async def submit_demo(request: Request):
        try:
            body = await _parse_json_body(request)

        except OverflowError:
            return JSONResponse(
                status_code=413,
                content={
                    "error": "Request payload too large."
                },
            )

        except Exception:
            return JSONResponse(
                status_code=400,
                content={
                    "error": "Invalid JSON request body."
                },
            )

        try:
            auth_svc, leads_svc = _require_services()

            session_status, session_body = auth_svc.get_session(
                request.headers.get("authorization")
            )

            auth_email = (
                session_body["user"]["email"]
                if session_status == 200
                else None
            )

            status_code, res_body = leads_svc.submit_demo(
                body,
                _client_ip(request),
                auth_email,
            )

            return JSONResponse(
                status_code=status_code,
                content=res_body,
            )

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        except Exception:
            return JSONResponse(
                status_code=500,
                content={
                    "error": (
                        "Could not save demo request right now. "
                        "Please try again."
                    )
                },
            )

    # List demo requests for authenticated user
    @app.get("/api/demo")
    def list_demos(request: Request):
        try:
            auth_svc, leads_svc = _require_services()

        except MongoDatabaseUnavailableError as err:
            return JSONResponse(
                status_code=503,
                content={"error": str(err)},
            )

        session_status, session_body = auth_svc.get_session(
            request.headers.get("authorization")
        )

        if session_status != 200:
            return JSONResponse(
                status_code=session_status,
                content=session_body,
            )

        demos = leads_svc.list_demo_requests(
            session_body["user"]["email"]
        )

        return {
            "ok": True,
            "demoRequests": demos,
        }

    # API 404 handler
    @app.api_route(
        "/api/{full_path:path}",
        methods=[
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
        ],
    )
    def api_not_found(full_path: str):
        return JSONResponse(
            status_code=404,
            content={
                "error": "API endpoint not found."
            },
        )

    # Frontend build directory
    dist_dir = (
        Path(__file__).resolve().parent.parent / "dist"
    ).resolve()

    assets_dir = dist_dir / "assets"

    if assets_dir.is_dir():
        app.mount(
            "/assets",
            StaticFiles(directory=str(assets_dir)),
            name="assets",
        )

    # Serve React frontend
    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if not dist_dir.is_dir():
            return JSONResponse(
                status_code=404,
                content={
                    "error": (
                        "Frontend build not found. "
                        "Run npm run build first."
                    )
                },
            )

        if full_path:
            candidate = (dist_dir / full_path).resolve()

            if (
                candidate.is_relative_to(dist_dir)
                and candidate.is_file()
            ):
                return FileResponse(str(candidate))

        index_file = dist_dir / "index.html"

        if index_file.is_file():
            return FileResponse(str(index_file))

        return JSONResponse(
            status_code=404,
            content={
                "error": "Frontend entry file not found."
            },
        )

    return app


# Application instance used by Uvicorn
app = create_app()
