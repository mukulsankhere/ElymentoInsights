from __future__ import annotations

from typing import Any

from .config import Settings


class MongoDatabaseUnavailableError(RuntimeError):
    """Raised when MONGODB_URI is missing or MongoDB is unreachable."""


def create_mongo_database(settings: Settings) -> tuple[Any, Any]:
    if not settings.mongodb_uri:
        raise MongoDatabaseUnavailableError(
            "MONGODB_URI environment variable is not configured."
        )

    from pymongo import ASCENDING, DESCENDING, MongoClient

    client = MongoClient(
        settings.mongodb_uri,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
    )
    db = client[settings.mongodb_db_name]
    ensure_indexes(db, ascending=ASCENDING, descending=DESCENDING)
    return client, db


def ensure_indexes(db: Any, ascending: int = 1, descending: int = -1) -> None:
    db["users"].create_index([("email", ascending)], unique=True)
    db["otp_challenges"].create_index([("email", ascending)], unique=True)
    db["otp_challenges"].create_index([("expires_at_dt", ascending)], expireAfterSeconds=0)
    db["sessions"].create_index([("session_id", ascending)], unique=True)
    db["sessions"].create_index([("expires_at_dt", ascending)], expireAfterSeconds=0)
    db["login_events"].create_index([("email", ascending)])
    db["leads"].create_index([("id", ascending)], unique=True)
    db["leads"].create_index([("created_at", descending)])
    db["demo_requests"].create_index([("id", ascending)], unique=True)
    db["demo_requests"].create_index([("email", ascending)])
    db["demo_requests"].create_index([("user_email", ascending)])
    db["demo_requests"].create_index([("created_at", descending)])
