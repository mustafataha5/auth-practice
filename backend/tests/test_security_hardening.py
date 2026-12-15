import uuid

import pytest
from argon2 import PasswordHasher
from redis.exceptions import RedisError
from sqlalchemy import select

from app.core import rate_limit
from app.core.security import password_needs_upgrade, verify_password
from app.main import app
from app.models.refresh_session import RefreshSession
from app.models.user import User

HEADERS = {"Origin": "http://localhost:4200", "X-CSRF-Intent": "1"}
EMAIL = "policy@example.com"


def submit(client, action, password):
    return client.post(
        f"/api/v1/auth/{action}",
        headers=HEADERS,
        json={"email": EMAIL, "password": password},
    )


@pytest.mark.parametrize("password", ["a" * 14, "b" * 129, " " * 15])
def test_registration_rejects_invalid_length_or_blank(client, password):
    response = submit(client, "register", password)
    assert response.status_code == 422
    assert password not in response.text
    assert "input" not in response.json()["detail"][0]


@pytest.mark.parametrize("password", ["🌱" * 14 + "x", "x" * 127 + "🌱"])
def test_registration_length_boundaries(client, password):
    assert submit(client, "register", password).status_code == 202
    assert submit(client, "login", password).status_code == 200


@pytest.mark.parametrize("password", [
    " PasswordPASSWORD ", "123456789012345", "a" * 15, "ThisIsMyPassword",
])
def test_common_password_rejected_without_echo(client, db_session, password):
    response = submit(client, "register", password)
    assert response.status_code == 422
    assert response.json()["detail"][0]["type"] == "common_password"
    assert password not in response.text
    assert db_session.scalar(select(User)) is None


@pytest.mark.parametrize("case", ["success", "wrong", "inactive"])
def test_legacy_password_upgrade(client, db_session, case):
    password = "old-pass"
    original = PasswordHasher(time_cost=1).hash(password)
    assert password_needs_upgrade(original)
    user = User(email=EMAIL, password_hash=original, is_active=case != "inactive")
    db_session.add(user)
    db_session.commit()

    response = submit(client, "login", "incorrect" if case == "wrong" else password)
    db_session.refresh(user)
    if case != "success":
        assert response.status_code == 401
        assert user.password_hash == original
        assert db_session.scalar(select(RefreshSession)) is None
        return

    assert response.status_code == 200
    upgraded = user.password_hash
    assert upgraded != original
    assert not password_needs_upgrade(upgraded)
    assert verify_password(password, upgraded)
    assert submit(client, "login", password).status_code == 200
    db_session.refresh(user)
    assert user.password_hash == upgraded


def test_refresh_limit_preserves_session(client, monkeypatch):
    password = "a unique test passphrase"
    assert submit(client, "register", password).status_code == 202
    assert submit(client, "login", password).status_code == 200
    monkeypatch.delitem(app.dependency_overrides, rate_limit.refresh_rate_limit)
    peer = f"test-{uuid.uuid4()}"
    monkeypatch.setattr(rate_limit, "client_ip", lambda request: peer)
    key = f"auth:refresh:ip:{peer}"
    redis = rate_limit.redis_client
    try:
        redis.set(key, 29, ex=60)
        url = "/api/v1/auth/refresh"
        assert client.post(url, headers=HEADERS).status_code == 200
        response = client.post(url, headers=HEADERS)
        assert response.status_code == 429
        assert 1 <= int(response.headers["Retry-After"]) <= 60
        assert "set-cookie" not in response.headers
        redis.delete(key)
        assert client.post(url, headers=HEADERS).status_code == 200
        assert 0 < redis.ttl(key) <= 60
    finally:
        redis.delete(key)


def test_refresh_fails_closed_when_redis_unavailable(client, monkeypatch):
    def unavailable(*args):
        raise RedisError()

    monkeypatch.delitem(app.dependency_overrides, rate_limit.refresh_rate_limit)
    monkeypatch.setattr(rate_limit.redis_client, "eval", unavailable)
    response = client.post("/api/v1/auth/refresh", headers=HEADERS)
    assert response.status_code == 503
    assert "set-cookie" not in response.headers
