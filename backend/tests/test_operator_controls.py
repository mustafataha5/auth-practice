from uuid import uuid4

import pytest
from sqlalchemy import select

from app.core import rate_limit
from app.main import app
from app.models.user_role import UserRole
from app.operator_cli import apply_change

HEADERS = {"Origin": "http://localhost:4200", "X-CSRF-Intent": "1"}
DATA = {"email": "member@example.com", "password": "Example-password-2026!"}


def post(client, name, data=DATA):
    return client.post("/api/v1/auth/" + name, json=data, headers=HEADERS)


def test_shared_window_across_ips(client, monkeypatch):
    email = f"{uuid4()}@example.com"
    key = rate_limit.account_key(email)
    assert email not in key
    redis = rate_limit.redis_client
    monkeypatch.delitem(app.dependency_overrides, rate_limit.login_account_limit)
    monkeypatch.delitem(app.dependency_overrides, rate_limit.login_rate_limit)
    ips = [str(uuid4()), str(uuid4())]
    try:
        redis.set(key, 5, ex=35)
        monkeypatch.setattr(rate_limit, "client_ip", lambda request: ips[0])
        assert post(client, "login", dict(DATA, email=email)).status_code == 401
        monkeypatch.setattr(rate_limit, "client_ip", lambda request: ips[1])
        blocked = post(client, "login", dict(DATA, email=email.upper()))
        assert blocked.status_code == 429
        assert 0 < int(blocked.headers["Retry-After"]) <= 35
        assert "set-cookie" not in blocked.headers
    finally:
        redis.delete(key, *(f"auth:login:ip:{ip}" for ip in ips))


@pytest.mark.parametrize("action", ["grant-admin", "reset-password"])
def test_operator_change_revokes_session(client, db_session, action):
    assert post(client, "register").status_code == 202
    token = post(client, "login").json()["access_token"]
    password = "A-different-local-passphrase!"
    apply_change(db_session, action, DATA["email"], password)
    db_session.commit()
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer " + token}).status_code == 401
    assert post(client, "refresh", {}).status_code == 401
    if action == "reset-password":
        assert post(client, "login").status_code == 401
        assert post(client, "login", dict(DATA, password=password)).status_code == 200
    else:
        assert apply_change(db_session, action, DATA["email"]) == "Already ADMIN"
        assert len(db_session.scalars(select(UserRole)).all()) == 2


def test_reset_policy_and_missing_account(client, db_session):
    with pytest.raises(ValueError):
        apply_change(db_session, "grant-admin", DATA["email"])
    post(client, "register")
    with pytest.raises(ValueError):
        apply_change(db_session, "reset-password", DATA["email"], "short")
    assert post(client, "login").status_code == 200
