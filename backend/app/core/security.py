"""Authentication + rate limiting.

* If ``FIREBASE_PROJECT_ID`` is configured, Firebase ID tokens (sent by the Angular app as a Bearer
  token) are verified against Google's public keys, and the Firebase uid scopes all user data.
* Otherwise (local development / guest mode) the client's ``X-Guest-Id`` header scopes the data.
* ``AUTH_REQUIRED=true`` rejects requests without a valid token.
"""

from __future__ import annotations

import logging
import re
import threading
import time
from collections import deque
from dataclasses import dataclass

from fastapi import Header, Request

from app.core.config import get_settings
from app.core.errors import AppError, RateLimitError

logger = logging.getLogger(__name__)

_GUEST_ID = re.compile(r"^[A-Za-z0-9_-]{8,64}$")


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str | None = None
    is_guest: bool = True


class _CachedRequest:
    """google-auth transport whose cert fetches are cached for an hour (avoids a network call per request)."""

    def __init__(self) -> None:
        import google.auth.transport.requests
        import requests

        self._session = requests.Session()
        self._inner = google.auth.transport.requests.Request(session=self._session)
        self._cache: dict[str, tuple[float, object]] = {}

    def __call__(self, url, method="GET", **kwargs):
        if method == "GET":
            hit = self._cache.get(url)
            if hit and time.time() - hit[0] < 3600:
                return hit[1]
            resp = self._inner(url, method=method, **kwargs)
            self._cache[url] = (time.time(), resp)
            return resp
        return self._inner(url, method=method, **kwargs)


_transport: _CachedRequest | None = None


def _verify_firebase(token: str, project_id: str) -> dict:
    global _transport
    from google.oauth2 import id_token

    if _transport is None:
        _transport = _CachedRequest()
    return id_token.verify_firebase_token(token, _transport, audience=project_id)


async def get_current_user(
    authorization: str | None = Header(default=None),
    x_guest_id: str | None = Header(default=None),
) -> CurrentUser:
    s = get_settings()
    if authorization and authorization.lower().startswith("bearer ") and s.firebase_project_id:
        token = authorization.split(" ", 1)[1].strip()
        try:
            claims = _verify_firebase(token, s.firebase_project_id)
            return CurrentUser(id=f"fb:{claims['sub']}", email=claims.get("email"), is_guest=False)
        except Exception as exc:
            logger.info("Invalid Firebase token: %s", exc)
            raise AppError(
                "Your session has expired. Please sign in again.", code="unauthorized", status_code=401
            ) from exc
    if s.auth_required:
        raise AppError("Authentication required.", code="unauthorized", status_code=401)
    if x_guest_id and _GUEST_ID.match(x_guest_id):
        return CurrentUser(id=f"guest:{x_guest_id}")
    return CurrentUser(id="guest:anonymous")


class RateLimiter:
    """In-process sliding-window limiter for expensive (LLM) endpoints. Swap for Redis when scaling out."""

    def __init__(self, per_minute: int):
        self.per_minute = per_minute
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        with self._lock:
            q = self._hits.setdefault(key, deque())
            while q and now - q[0] > 60:
                q.popleft()
            if len(q) >= self.per_minute:
                retry = int(60 - (now - q[0])) + 1
                raise RateLimitError(f"Too many requests. Please wait {retry}s and try again.")
            q.append(now)


_limiter: RateLimiter | None = None


def get_rate_limiter() -> RateLimiter:
    global _limiter
    if _limiter is None:
        _limiter = RateLimiter(get_settings().rate_limit_per_minute)
    return _limiter


async def rate_limited_user(request: Request, authorization: str | None = Header(default=None),
                            x_guest_id: str | None = Header(default=None)) -> CurrentUser:
    user = await get_current_user(authorization, x_guest_id)
    ip = request.client.host if request.client else "unknown"
    get_rate_limiter().check(f"{user.id}|{ip}")
    return user
