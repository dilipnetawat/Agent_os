from typing import List, Optional
from fastapi import Depends, Header, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.security import decode_token
from app.db.session import get_db
from app.models.user import User
from app.models.workspace import Workspace, WorkspaceMembership

security_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    token: Optional[str] = Query(None, description="Optional bearer token for direct links/downloads"),
    db: Session = Depends(get_db)
) -> User:
    """Validate bearer token (from Authorization header or query param) and return the authenticated user."""
    raw_token = auth.credentials if (auth and auth.credentials) else token
    if not raw_token:
        raise AuthenticationError("Authorization header or token parameter missing")

    payload = decode_token(raw_token)
    if not payload or payload.get("type") != "access":
        raise AuthenticationError("Invalid or expired authentication token")

    user_id = payload.get("sub")
    if not user_id:
        raise AuthenticationError("Malformed token subject")

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise AuthenticationError("User not found or account is deactivated")

    return user


def verify_workspace_access(
    workspace_id: str,
    user: User,
    db: Session,
    allowed_roles: Optional[List[str]] = None
) -> WorkspaceMembership:
    """Enforce workspace membership and role authorization."""
    membership = (
        db.query(WorkspaceMembership)
        .filter(
            WorkspaceMembership.workspace_id == workspace_id,
            WorkspaceMembership.user_id == user.id
        )
        .first()
    )
    if not membership:
        raise PermissionDeniedError("Access to this workspace is forbidden")

    if allowed_roles and membership.role not in allowed_roles:
        raise PermissionDeniedError(f"Insufficient permissions. Required role: {allowed_roles}")

    return membership
