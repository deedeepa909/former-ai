"""SQLite-backed Username & Password Authentication, Sessions, Recovery Codes, and Preferences."""

from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import sqlite3
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

AUTH_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "agripulse_auth.db"
SESSION_COOKIE_NAME = "agripulse_session"
PBKDF2_ITERATIONS = 260_000

_RATE_LOCK = threading.Lock()
_FAILED_LOGINS: dict[str, list[float]] = {}
MAX_LOGIN_FAILURES = 5
RATE_WINDOW_SEC = 300.0


class AuthError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _init_auth_db() -> sqlite3.Connection:
    AUTH_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(AUTH_DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            user_id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    # Preserve existing DB records if an earlier schema exists
    cols = {r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()}
    if "username" not in cols:
        conn.execute("ALTER TABLE users ADD COLUMN username TEXT")
    conn.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)")

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS user_sessions (
            session_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            token_hash TEXT UNIQUE NOT NULL,
            remember_me INTEGER NOT NULL DEFAULT 0,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS password_recovery (
            recovery_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            code_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS user_preferences (
            user_id TEXT PRIMARY KEY,
            preferred_language TEXT NOT NULL DEFAULT 'en',
            preferred_commodity TEXT NOT NULL DEFAULT 'Tomato',
            preferred_market TEXT NOT NULL DEFAULT 'Davangere',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
        """
    )
    conn.commit()
    return conn


def normalize_username(raw_username: str) -> str:
    clean = str(raw_username or "").strip().lower()
    if not re.fullmatch(r"[a-z0-9_.-]{3,30}", clean):
        raise AuthError(
            "Username must be 3–30 characters using letters, numbers, '.', '_' or '-'.",
            422,
        )
    return clean


def _hash_password(password: str) -> str:
    if len(password) < 6:
        raise AuthError("Password must be at least 6 characters long.", 422)
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${dk.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, iters_str, salt_hex, hash_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iters = int(iters_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iters)
        return hmac.compare_digest(candidate, expected)
    except Exception:
        return False


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _check_login_rate_limit(rate_key: str) -> None:
    now = time.monotonic()
    with _RATE_LOCK:
        attempts = [t for t in _FAILED_LOGINS.get(rate_key, []) if now - t < RATE_WINDOW_SEC]
        _FAILED_LOGINS[rate_key] = attempts
        if len(attempts) >= MAX_LOGIN_FAILURES:
            raise AuthError(
                "Too many failed login attempts. Please wait 5 minutes and try again.",
                429,
            )


def _record_login_failure(rate_key: str) -> None:
    now = time.monotonic()
    with _RATE_LOCK:
        attempts = [t for t in _FAILED_LOGINS.get(rate_key, []) if now - t < RATE_WINDOW_SEC]
        attempts.append(now)
        _FAILED_LOGINS[rate_key] = attempts


def _clear_login_failures(rate_key: str) -> None:
    with _RATE_LOCK:
        _FAILED_LOGINS.pop(rate_key, None)


def _user_dict(row: sqlite3.Row, pref_row: sqlite3.Row | None = None) -> dict[str, Any]:
    return {
        "user_id": row["user_id"],
        "full_name": row["full_name"],
        "username": row["username"],
        "created_at": row["created_at"],
        "preferences": {
            "preferred_language": pref_row["preferred_language"] if pref_row else "en",
            "preferred_commodity": pref_row["preferred_commodity"] if pref_row else "Tomato",
            "preferred_market": pref_row["preferred_market"] if pref_row else "Davangere",
        },
    }


def _create_session(conn: sqlite3.Connection, user_id: str, remember_me: bool) -> tuple[str, int]:
    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_token(raw_token)
    max_age_sec = 30 * 86400 if remember_me else 86400
    now = _utc_now()
    expires = now + timedelta(seconds=max_age_sec)
    conn.execute(
        """
        INSERT INTO user_sessions (session_id, user_id, token_hash, remember_me, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            str(uuid.uuid4()),
            user_id,
            token_hash,
            1 if remember_me else 0,
            expires.isoformat(),
            now.isoformat(),
        ),
    )
    return raw_token, max_age_sec


def _issue_recovery_code(conn: sqlite3.Connection, user_id: str) -> str:
    """Create a one-time 8-character recovery code (valid 365 days until used)."""
    code = f"AGP-{secrets.token_hex(3).upper()}"
    salt = secrets.token_hex(8)
    code_hash = f"{salt}${_hash_token(salt + code)}"
    now = _utc_now()
    expires = now + timedelta(days=365)
    conn.execute("UPDATE password_recovery SET used = 1 WHERE user_id = ? AND used = 0", (user_id,))
    rec_cols = {r[1] for r in conn.execute("PRAGMA table_info(password_recovery)").fetchall()}
    if "mobile" in rec_cols:
        conn.execute(
            """
            INSERT INTO password_recovery (recovery_id, user_id, mobile, code_hash, expires_at, used, created_at)
            VALUES (?, ?, '', ?, ?, 0, ?)
            """,
            (str(uuid.uuid4()), user_id, code_hash, expires.isoformat(), now.isoformat()),
        )
    else:
        conn.execute(
            """
            INSERT INTO password_recovery (recovery_id, user_id, code_hash, expires_at, used, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (str(uuid.uuid4()), user_id, code_hash, expires.isoformat(), now.isoformat()),
        )
    return code


def register_user(
    full_name: str,
    username: str,
    password: str,
) -> tuple[dict[str, Any], str, int, str]:
    clean_name = full_name.strip()
    if len(clean_name) < 2:
        raise AuthError("Full name must be at least 2 characters.", 422)
    norm_user = normalize_username(username)
    pw_hash = _hash_password(password)
    user_id = str(uuid.uuid4())
    now_iso = _utc_now().isoformat()

    conn = _init_auth_db()
    try:
        existing = conn.execute("SELECT user_id FROM users WHERE username = ?", (norm_user,)).fetchone()
        if existing:
            raise AuthError("This username is already taken. Please choose another.", 409)

        cols = {r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()}
        if "mobile" in cols:
            # Compatibility if migrating from earlier table that had NOT NULL columns
            conn.execute(
                """
                INSERT INTO users (user_id, full_name, username, account_type, mobile, district, preferred_market, password_hash, created_at, updated_at)
                VALUES (?, ?, ?, 'Farmer', ?, 'Karnataka', 'Davangere', ?, ?, ?)
                """,
                (user_id, clean_name, norm_user, f"u_{user_id[:12]}", pw_hash, now_iso, now_iso),
            )
        else:
            conn.execute(
                """
                INSERT INTO users (user_id, full_name, username, password_hash, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (user_id, clean_name, norm_user, pw_hash, now_iso, now_iso),
            )

        conn.execute(
            """
            INSERT INTO user_preferences (user_id, preferred_language, preferred_commodity, preferred_market, updated_at)
            VALUES (?, 'en', 'Tomato', 'Davangere', ?)
            """,
            (user_id, now_iso),
        )
        recovery_code = _issue_recovery_code(conn, user_id)
        raw_token, max_age = _create_session(conn, user_id, remember_me=True)
        conn.commit()
        user_row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
        pref_row = conn.execute("SELECT * FROM user_preferences WHERE user_id = ?", (user_id,)).fetchone()
        return _user_dict(user_row, pref_row), raw_token, max_age, recovery_code
    finally:
        conn.close()


def login_user(
    username: str,
    password: str,
    remember_me: bool = False,
    client_ip: str = "local",
) -> tuple[dict[str, Any], str, int]:
    norm_user = normalize_username(username)
    rate_key = f"{client_ip}|{norm_user}"
    _check_login_rate_limit(rate_key)

    conn = _init_auth_db()
    try:
        row = conn.execute("SELECT * FROM users WHERE username = ?", (norm_user,)).fetchone()
        if not row or not _verify_password(password, row["password_hash"]):
            _record_login_failure(rate_key)
            raise AuthError("Invalid username or password.", 401)

        _clear_login_failures(rate_key)
        raw_token, max_age = _create_session(conn, row["user_id"], remember_me=remember_me)
        conn.commit()
        pref_row = conn.execute("SELECT * FROM user_preferences WHERE user_id = ?", (row["user_id"],)).fetchone()
        return _user_dict(row, pref_row), raw_token, max_age
    finally:
        conn.close()


def get_session_user(raw_token: str | None) -> dict[str, Any] | None:
    if not raw_token:
        return None
    token_hash = _hash_token(raw_token)
    conn = _init_auth_db()
    try:
        sess = conn.execute(
            "SELECT user_id, expires_at FROM user_sessions WHERE token_hash = ?",
            (token_hash,),
        ).fetchone()
        if not sess:
            return None
        if datetime.fromisoformat(sess["expires_at"]) <= _utc_now():
            conn.execute("DELETE FROM user_sessions WHERE token_hash = ?", (token_hash,))
            conn.commit()
            return None
        user_row = conn.execute("SELECT * FROM users WHERE user_id = ?", (sess["user_id"],)).fetchone()
        if not user_row:
            return None
        pref_row = conn.execute("SELECT * FROM user_preferences WHERE user_id = ?", (sess["user_id"],)).fetchone()
        return _user_dict(user_row, pref_row)
    finally:
        conn.close()


def logout_session(raw_token: str | None) -> None:
    if not raw_token:
        return
    token_hash = _hash_token(raw_token)
    conn = _init_auth_db()
    try:
        conn.execute("DELETE FROM user_sessions WHERE token_hash = ?", (token_hash,))
        conn.commit()
    finally:
        conn.close()


def confirm_password_recovery(username: str, recovery_code: str, new_password: str) -> dict[str, Any]:
    norm_user = normalize_username(username)
    pw_hash = _hash_password(new_password)
    clean_code = recovery_code.strip().upper()

    conn = _init_auth_db()
    try:
        user_row = conn.execute("SELECT user_id FROM users WHERE username = ?", (norm_user,)).fetchone()
        if not user_row:
            raise AuthError("No account found for this username.", 404)

        rec_row = conn.execute(
            """
            SELECT recovery_id, code_hash, expires_at
            FROM password_recovery
            WHERE user_id = ? AND used = 0
            ORDER BY created_at DESC
            LIMIT 1
            """,
            (user_row["user_id"],),
        ).fetchone()
        if not rec_row:
            raise AuthError("No unused recovery code found for this account.", 400)
        if datetime.fromisoformat(rec_row["expires_at"]) <= _utc_now():
            raise AuthError("Recovery code has expired.", 400)

        salt, expected_hash = rec_row["code_hash"].split("$", 1)
        if not hmac.compare_digest(_hash_token(salt + clean_code), expected_hash):
            raise AuthError("Invalid one-time recovery code.", 400)

        now_iso = _utc_now().isoformat()
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE user_id = ?",
            (pw_hash, now_iso, user_row["user_id"]),
        )
        conn.execute("UPDATE password_recovery SET used = 1 WHERE recovery_id = ?", (rec_row["recovery_id"],))
        # Issue a fresh one-time recovery code for future use & revoke old sessions
        next_code = _issue_recovery_code(conn, user_row["user_id"])
        conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_row["user_id"],))
        conn.commit()
        return {
            "ok": True,
            "new_recovery_code": next_code,
            "message": "Password reset successfully. Save your new one-time recovery code and log in.",
        }
    finally:
        conn.close()


def update_user_profile(
    user_id: str,
    full_name: str | None = None,
    preferred_language: str | None = None,
    preferred_commodity: str | None = None,
    preferred_market: str | None = None,
) -> dict[str, Any]:
    conn = _init_auth_db()
    try:
        row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            raise AuthError("User not found.", 404)
        now_iso = _utc_now().isoformat()
        new_name = full_name.strip() if full_name and len(full_name.strip()) >= 2 else row["full_name"]

        conn.execute(
            "UPDATE users SET full_name = ?, updated_at = ? WHERE user_id = ?",
            (new_name, now_iso, user_id),
        )
        pref_row = conn.execute("SELECT * FROM user_preferences WHERE user_id = ?", (user_id,)).fetchone()
        lang = preferred_language if preferred_language in ("en", "kn", "hi") else (pref_row["preferred_language"] if pref_row else "en")
        comm = preferred_commodity if preferred_commodity in ("Tomato", "Onion") else (pref_row["preferred_commodity"] if pref_row else "Tomato")
        mkt = preferred_market.strip() if preferred_market and preferred_market.strip() else (pref_row["preferred_market"] if pref_row else "Davangere")
        conn.execute(
            """
            INSERT INTO user_preferences (user_id, preferred_language, preferred_commodity, preferred_market, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                preferred_language = excluded.preferred_language,
                preferred_commodity = excluded.preferred_commodity,
                preferred_market = excluded.preferred_market,
                updated_at = excluded.updated_at
            """,
            (user_id, lang, comm, mkt, now_iso),
        )
        conn.commit()
        updated_user = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
        updated_pref = conn.execute("SELECT * FROM user_preferences WHERE user_id = ?", (user_id,)).fetchone()
        return _user_dict(updated_user, updated_pref)
    finally:
        conn.close()
