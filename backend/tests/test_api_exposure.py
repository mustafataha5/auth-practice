import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.db.session import get_db
from app.main import create_app, internal_app


@pytest.mark.parametrize("debug", [False, True])
def test_public_routes(monkeypatch, debug):
    monkeypatch.setattr(settings, "DEBUG", debug)
    with TestClient(create_app()) as api:
        assert api.get("/health").json() == {"status": "ok"}
        assert api.get("/health/db").status_code == 404
        for path in ("/docs", "/redoc", "/openapi.json", "/docs/oauth2-redirect"):
            assert api.get(path).status_code == (200 if debug else 404)
        if debug:
            paths = api.get("/openapi.json").json()["paths"]
            assert "/health/db" not in paths
            assert "/api/v1/auth/login" in paths


def test_internal_routes(db_session, monkeypatch):
    monkeypatch.setitem(internal_app.dependency_overrides, get_db, lambda: db_session)
    with TestClient(internal_app) as api:
        for path in ("/docs", "/redoc", "/openapi.json", "/api/v1/auth/me"):
            assert api.get(path).status_code == 404
        assert api.get("/health/db").json()["database"] == "connected"


def test_database_unavailable(db_session, monkeypatch):
    def fail(*args, **kwargs):
        raise SQLAlchemyError("private diagnostic")

    monkeypatch.setattr(db_session, "execute", fail)
    monkeypatch.setitem(internal_app.dependency_overrides, get_db, lambda: db_session)
    with TestClient(internal_app) as api:
        result = api.get("/health/db")
        assert result.status_code == 503
        assert result.json() == {"detail": "Database unavailable"}
