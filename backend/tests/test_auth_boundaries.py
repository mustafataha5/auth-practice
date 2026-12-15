from datetime import timedelta
from uuid import uuid4

import jwt
import pytest
from redis.exceptions import RedisError
from sqlalchemy import select

from app.core import rate_limit
from app.core.config import settings
from app.core.tokens import decode_access_token, utc_now
from app.main import app
from app.models.refresh_session import RefreshSession
from app.models.refresh_token_history import RefreshTokenHistory
from app.models.user import User

BASE = "/api/v1/auth"
HEADERS = {"Origin": "http://localhost:4200", "X-CSRF-Intent": "1"}
DATA = {"email": "boundary@example.com", "password": "a unique test passphrase"}


def post(client, action, data=DATA):
    return client.post(f"{BASE}/{action}", headers=HEADERS, json=data)


def me(client, token):
    return client.get(f"{BASE}/me", headers={"Authorization": f"Bearer {token}"})


@pytest.fixture
def token(client):
    assert post(client, "register").status_code == 202
    response = post(client, "login")
    assert response.status_code == 200
    return response.json()["access_token"]


def check_rejection(response):
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid refresh session"}
    assert response.headers["cache-control"] == "no-store"
    assert "max-age=0" in response.headers["set-cookie"].lower()


@pytest.mark.parametrize("case", ["expired", "inactive"])
def test_session_rejection(client, db_session, token, case):
    session = db_session.scalar(select(RefreshSession))
    original = session.token_hash
    if case == "expired":
        session.expires_at = utc_now() - timedelta(minutes=1)
    else:
        db_session.get(User, session.user_id).is_active = False
    db_session.commit()

    assert me(client, token).status_code == 401
    check_rejection(post(client, "refresh", None))
    db_session.refresh(session)
    assert session.revoked
    assert session.token_hash == original
    assert db_session.scalar(select(RefreshTokenHistory)) is None


@pytest.mark.parametrize("case", ["expired", "type", "missing_sid", "other_user"])
def test_access_claims(client, token, case):
    claims = decode_access_token(token)
    if case == "expired":
        claims["iat"] = claims["nbf"] = utc_now() - timedelta(hours=1)
        claims["exp"] = utc_now() - timedelta(minutes=1)
    elif case == "type":
        claims["type"] = "refresh"
    elif case == "missing_sid":
        del claims["sid"]
    else:
        other = dict(DATA, email="second@example.com")
        assert post(client, "register", other).status_code == 202
        second = post(client, "login", other).json()["access_token"]
        claims["sid"] = decode_access_token(second)["sid"]

    invalid = jwt.encode(claims, settings.JWT_SECRET_KEY.get_secret_value(), algorithm="HS256")
    response = me(client, invalid)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert me(client, token).status_code == 200


@pytest.mark.parametrize("value", ["broken", "invalid.secret", f"{uuid4()}.", f"{uuid4()}." + "x" * 257])
def test_malformed_cookie(client, value):
    client.cookies.set("refresh_token", value)
    check_rejection(post(client, "refresh", None))


@pytest.mark.parametrize("action,limit", [
    ("register", rate_limit.registration_rate_limit),
    ("login", rate_limit.login_rate_limit),
])
def test_redis_outage(client, db_session, monkeypatch, action, limit):
    def unavailable(*args):
        raise RedisError()

    monkeypatch.delitem(app.dependency_overrides, limit)
    monkeypatch.setattr(rate_limit.redis_client, "eval", unavailable)
    response = post(client, action)
    assert response.status_code == 503
    assert "set-cookie" not in response.headers
    assert db_session.scalar(select(User)) is None
    assert db_session.scalar(select(RefreshSession)) is None


def test_registration_limit(client, db_session, monkeypatch):
    monkeypatch.delitem(app.dependency_overrides, rate_limit.registration_rate_limit)
    peer = f"test-{uuid4()}"
    monkeypatch.setattr(rate_limit, "client_ip", lambda request: peer)
    key = f"auth:register:ip:{peer}"
    redis = rate_limit.redis_client
    try:
        redis.set(key, 4, ex=3600)
        assert post(client, "register").status_code == 202
        other = dict(DATA, email="blocked@example.com")
        response = post(client, "register", other)
        assert response.status_code == 429
        assert 1 <= int(response.headers["Retry-After"]) <= 3600
        assert db_session.scalar(select(User).where(User.email == other["email"])) is None
    finally:
        redis.delete(key)
