import secrets

from itsdangerous import BadSignature, URLSafeTimedSerializer

from app.config import settings

SESSION_SALT = "ai-engineering-lab-dashboard-session"
SESSION_MAX_AGE = 60 * 60 * 8  # 8 hours


serializer = URLSafeTimedSerializer(
    secret_key=settings.SESSION_SECRET_KEY.get_secret_value(),
    salt=SESSION_SALT,
)


def verify_dashboard_password(password: str) -> bool:
    expected_password = settings.DASHBOARD_PASSWORD.get_secret_value()

    return secrets.compare_digest(
        password,
        expected_password,
    )


def create_dashboard_session() -> str:
    return serializer.dumps(
        {
            "authenticated": True,
            "nonce": secrets.token_urlsafe(32),
        }
    )


def verify_dashboard_session(token: str) -> bool:
    if not token:
        return False

    try:
        payload = serializer.loads(
            token,
            max_age=SESSION_MAX_AGE,
        )
        return payload.get("authenticated") is True

    except BadSignature:
        return False
