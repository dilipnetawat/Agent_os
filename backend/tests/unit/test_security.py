from datetime import timedelta
import pytest
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password
)


def test_password_hashing():
    plain = "SuperSecurePassword123!"
    hashed = hash_password(plain)

    assert hashed != plain
    assert hashed.startswith("$argon2id$")
    assert verify_password(plain, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_jwt_access_token():
    user_id = "test-user-uuid-123"
    token = create_access_token(subject=user_id, claims={"role": "owner"})

    assert isinstance(token, str)
    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["role"] == "owner"
    assert payload["type"] == "access"


def test_jwt_refresh_token():
    user_id = "test-user-uuid-456"
    token = create_refresh_token(subject=user_id)

    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["type"] == "refresh"


def test_expired_token():
    user_id = "test-expired-user"
    # Create token already expired
    token = create_access_token(subject=user_id, expires_delta=timedelta(seconds=-10))
    payload = decode_token(token)
    assert payload is None
