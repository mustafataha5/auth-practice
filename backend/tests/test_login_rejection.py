from unittest.mock import patch

import pytest
from sqlalchemy import select

from app.models.refresh_session import RefreshSession
from app.models.user import User
from app.services import session_service

CSRF_HEADERS = {"Origin": "http://localhost:4200", "X-CSRF-Intent": "1"}


@pytest.mark.parametrize(
    "case",
    ["missing", "inactive", "wrong_password"],
)
def test_rejected_login_verifies_once_and_creates_no_session(
    client,
    db_session,
    case,
):
    credentials = {
        "email": "reject@example.com",
        "password": "StrongTestPass2026!",
    }

    # Prepare the account when required.
    if case != "missing":
        response = client.post(
            "/api/v1/auth/register",
            headers=CSRF_HEADERS,
            json=credentials,
        )

        assert response.status_code == 201

        user = db_session.scalar(
            select(User).where(
                User.email == credentials["email"]
            )
        )

        assert user is not None

        if case == "inactive":
            user.is_active = False
            db_session.commit()

        elif case == "wrong_password":
            credentials["password"] = "IncorrectPassword2026!"

    # Observe password verification while executing
    # the real password hashing verification logic.
    with patch.object(
        session_service,
        "verify_password",
        wraps=session_service.verify_password,
    ) as verify:

        response = client.post(
            "/api/v1/auth/login",
            headers=CSRF_HEADERS,
            json=credentials,
        )

    # Every rejected login must perform one verification.
    verify.assert_called_once()

    expected_hash = (
        session_service._DUMMY_PASSWORD_HASH
        if case == "missing"
        else user.password_hash
    )

    verify.assert_called_once_with(
        credentials["password"],
        expected_hash,
    )

    # All rejection cases must expose the same error.
    assert response.status_code == 401

    assert response.json() == {
        "detail": "Invalid email or password",
    }

    # Rejected credentials must never create a session.
    assert "refresh_token" not in response.cookies

    assert db_session.scalar(
        select(RefreshSession)
    ) is None