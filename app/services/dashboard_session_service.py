import hashlib
import hmac

from fastapi import HTTPException, Request, status

from app.config import settings
from app.services.dashboard_auth_service import verify_dashboard_session

SESSION_COOKIE_NAME = "dashboard_session"
SESSION_MAX_AGE = 60 * 60 * 8


def get_valid_dashboard_session(request: Request) -> str:
    session_token = request.cookies.get(SESSION_COOKIE_NAME)

    if not verify_dashboard_session(session_token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dashboard authentication required",
        )

    return session_token


async def require_dashboard_session(request: Request) -> bool:
    get_valid_dashboard_session(request)
    return True


def get_dashboard_session_fingerprint(request: Request) -> str:
    session_token = get_valid_dashboard_session(request)

    secret = settings.SESSION_SECRET_KEY.get_secret_value()

    fingerprint = hmac.new(
        secret.encode("utf-8"),
        session_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return fingerprint
