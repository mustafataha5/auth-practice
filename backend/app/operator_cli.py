"""Local operations only. Run with python -m app.operator_cli in the API container."""
import argparse
import sys
from getpass import getpass

from pydantic import ValidationError
from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.refresh_session import RefreshSession
from app.models.role import Role
from app.models.user import User
from app.models.user_role import UserRole
from app.schemas.user import UserRegister


def apply_change(db, action, email, password=None):
    user = db.scalar(select(User).where(
        User.email == email.lower(), User.is_active
    ).with_for_update())
    if user is None:
        raise ValueError("Active account required")
    if action == "grant-admin":
        role = db.scalars(select(Role).where(Role.name == "ADMIN")).one()
        added = db.execute(insert(UserRole).values(
            user_id=user.id, role_id=role.id
        ).on_conflict_do_nothing().returning(UserRole.user_id)).scalar_one_or_none()
        if added is None:
            return "Already ADMIN"
    elif action == "reset-password":
        try:
            data = UserRegister(email=user.email, password=password)
        except ValidationError:
            raise ValueError("Password does not meet registration policy") from None
        user.password_hash = hash_password(data.password)
    else:
        raise ValueError("Unsupported operation")
    db.execute(update(RefreshSession).where(
        RefreshSession.user_id == user.id, RefreshSession.revoked.is_(False)
    ).values(revoked=True))
    return "Updated account and revoked active sessions"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["grant-admin", "reset-password"])
    parser.add_argument("email")
    args = parser.parse_args()
    if not sys.stdin.isatty():
        raise SystemExit("Interactive terminal required")
    print("Verify account ownership independently before continuing.")
    if input(f"Confirm {args.action} by repeating {args.email}: ") != args.email:
        raise SystemExit("Cancelled")
    password = None
    if args.action == "reset-password":
        password = getpass("New password: ")
        if password != getpass("Repeat new password: "):
            raise SystemExit("Passwords differ")
    try:
        with SessionLocal.begin() as db:
            result = apply_change(db, args.action, args.email, password)
    except ValueError as exc:
        raise SystemExit(str(exc)) from None
    print(result)


if __name__ == "__main__":
    main()
