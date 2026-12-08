
from __future__ import annotations

from threading import Lock
from typing import Any

from pymongo import ASCENDING, DESCENDING, MongoClient

from .config import Settings


class MongoDatabaseUnavailableError(RuntimeError):
    """Raised when MongoDB is missing or unavailable."""


# Reuse the MongoDB client across warm serverless invocations.
_mongo_client: MongoClient | None = None
_mongo_db: Any | None = None
_mongo_uri: str | None = None
_mongo_lock = Lock()


def create_mongo_database(settings: Settings) -> tuple[Any, Any]:
    global _mongo_client, _mongo_db, _mongo_uri

    uri = settings.mongodb_uri

    if not uri:
        raise MongoDatabaseUnavailableError(
            "MONGODB_URI environment variable is not configured."
        )

    with _mongo_lock:
        if _mongo_client is not None and _mongo_uri == uri:
            return _mongo_client, _mongo_db

        # Close an old client if the configured URI changes.
        if _mongo_client is not None:
            _mongo_client.close()

        try:
            client = MongoClient(
                uri,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
                maxPoolSize=10,
                minPoolSize=0,
                maxIdleTimeMS=60000,
            )

            db = client[settings.mongodb_db_name]

            # Verify connectivity before returning the database.
            client.admin.command("ping")

            ensure_indexes(db)

            _mongo_client = client
            _mongo_db = db
            _mongo_uri = uri

            return client, db

        except Exception as exc:
            if "client" in locals():
                client.close()

            raise MongoDatabaseUnavailableError(
                "Could not connect to MongoDB Atlas."
            ) from exc


def ensure_indexes(db: Any) -> None:
    db["users"].create_index(
        [("email", ASCENDING)],
        unique=True,
    )

    db["otp_challenges"].create_index(
        [("email", ASCENDING)],
        unique=True,
    )
    db["otp_challenges"].create_index(
        [("expires_at_dt", ASCENDING)],
        expireAfterSeconds=0,
    )

    db["sessions"].create_index(
        [("session_id", ASCENDING)],
        unique=True,
    )
    db["sessions"].create_index(
        [("expires_at_dt", ASCENDING)],
        expireAfterSeconds=0,
    )

    db["login_events"].create_index(
        [("email", ASCENDING)],
    )

    db["leads"].create_index(
        [("id", ASCENDING)],
        unique=True,
    )
    db["leads"].create_index(
        [("created_at", DESCENDING)],
    )

    db["demo_requests"].create_index(
        [("id", ASCENDING)],
        unique=True,
    )
    db["demo_requests"].create_index(
        [("email", ASCENDING)],
    )
    db["demo_requests"].create_index(
        [("user_email", ASCENDING)],
    )
    db["demo_requests"].create_index(
        [("created_at", DESCENDING)],
    )
