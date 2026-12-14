
import uuid
from datetime import datetime

from pydantic_core import PydanticCustomError
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)


# Compare whole values only. Never change the password passed to Argon2.
_COMMON_PASSWORDS = frozenset({
    "password1234567", "password12345678", "password123456789",
    "password1234567890", "password123456!", "passwordpassword",
    "qwertyuiopasdfgh", "qwertyuiopasdfghjkl", "qwertyuiopasdfghjklzxcvbnm",
    "abcdefghijklmnopqrstuvwxyz", "iloveyouiloveyou", "letmeinletmeinletmein",
    "thisismypassword", "thisisapassword", "correcthorsebatterystaple",
    "correct horse battery staple", "authpractice123", "auth-practice123",
})


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(
        min_length=15,
        max_length=128,
    )

    @field_validator("email", mode="after")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Password cannot be blank")
        candidate = value.strip().casefold()
        if candidate in _COMMON_PASSWORDS or any(
            candidate == (unit * (len(candidate) // len(unit) + 1))[:len(candidate)]
            for unit in (candidate[0], "1234567890", "0123456789", "0987654321",
                         "password", "qwerty", "abc123", "123456", "123456789")
        ):
            raise PydanticCustomError("common_password", "Choose a less common password")
        return value


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    is_active: bool
    created_at: datetime
