import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.exceptions import AgentOSError, AuthenticationError, ConflictError, ValidationError
from app.core.logging import logger
from app.core.permissions import get_current_user
from app.core.rate_limit import enforce_rate_limit
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password
)
from app.db.session import get_db
from app.models.user import User, UserSession, OAuthAccount
from app.models.workspace import Workspace, WorkspaceMembership
from app.models.usage import Entitlement
from app.schemas.auth import LoginRequest, RefreshRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserProfileResponse, UserRead

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    enforce_rate_limit(request, max_requests=10, window_seconds=60, key_prefix="auth_reg")

    # Check if user already exists
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise ConflictError("An account with this email address already exists")

    # Create User
    new_user = User(
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        is_active=True,
        is_verified=False
    )
    db.add(new_user)
    db.flush()

    # Create default Personal Workspace
    ws_name = payload.workspace_name or f"{payload.full_name}'s Workspace"
    base_slug = ws_name.lower().replace(" ", "-").replace("'", "")[:40]
    random_suffix = secrets.token_hex(3)
    slug = f"{base_slug}-{random_suffix}"

    workspace = Workspace(
        name=ws_name,
        slug=slug,
        owner_id=new_user.id
    )
    db.add(workspace)
    db.flush()

    # Create Owner Membership
    membership = WorkspaceMembership(
        workspace_id=workspace.id,
        user_id=new_user.id,
        role="owner"
    )
    db.add(membership)

    # Create Free Tier Entitlement
    entitlement = Entitlement(
        workspace_id=workspace.id,
        plan_slug="free"
    )
    db.add(entitlement)

    # Issue tokens & session
    access_token = create_access_token(subject=new_user.id)
    refresh_token = create_refresh_token(subject=new_user.id)

    session = UserSession(
        user_id=new_user.id,
        refresh_token_hash=_hash_token(refresh_token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session)
    db.commit()

    # Set secure HttpOnly cookie for refresh token
    response.set_cookie(
        key="agentos_refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.ENVIRONMENT == "production",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user_id=new_user.id,
        email=new_user.email,
        full_name=new_user.full_name,
        default_workspace_id=workspace.id
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    enforce_rate_limit(request, max_requests=15, window_seconds=60, key_prefix="auth_login")

    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not user.hashed_password or not verify_password(payload.password, user.hashed_password):
        raise AuthenticationError("Invalid email or password")

    if not user.is_active:
        raise AuthenticationError("Account is suspended or deactivated")

    # Find personal or first workspace
    membership = db.query(WorkspaceMembership).filter(WorkspaceMembership.user_id == user.id).first()
    default_ws_id = membership.workspace_id if membership else ""

    access_token = create_access_token(subject=user.id)
    refresh_token = create_refresh_token(subject=user.id)

    session = UserSession(
        user_id=user.id,
        refresh_token_hash=_hash_token(refresh_token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session)
    db.commit()

    # Set secure HttpOnly cookie for refresh token
    response.set_cookie(
        key="agentos_refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.ENVIRONMENT == "production",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        default_workspace_id=default_ws_id
    )


def ensure_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.post("/refresh", response_model=TokenResponse)
def refresh(
    payload: RefreshRequest,
    response: Response,
    agentos_refresh_token: Optional[str] = Cookie(None),
    db: Session = Depends(get_db)
):
    token = payload.refresh_token or agentos_refresh_token
    if not token:
        raise AuthenticationError("Refresh token missing")

    decoded = decode_token(token)
    if not decoded or decoded.get("type") != "refresh":
        raise AuthenticationError("Invalid or expired refresh token")

    user_id = decoded.get("sub")
    token_hash = _hash_token(token)

    session = (
        db.query(UserSession)
        .filter(
            UserSession.user_id == user_id,
            UserSession.refresh_token_hash == token_hash,
            UserSession.is_revoked == False
        )
        .first()
    )
    if not session:
        raise AuthenticationError("Session expired or revoked")

    expires_at = ensure_utc(session.expires_at)
    if expires_at and expires_at < datetime.now(timezone.utc):
        raise AuthenticationError("Session expired or revoked")

    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise AuthenticationError("User not found or deactivated")

    # Rotate refresh session
    session.is_revoked = True

    new_access_token = create_access_token(subject=user.id)
    new_refresh_token = create_refresh_token(subject=user.id)

    new_session = UserSession(
        user_id=user.id,
        refresh_token_hash=_hash_token(new_refresh_token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(new_session)
    db.commit()

    response.set_cookie(
        key="agentos_refresh_token",
        value=new_refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.ENVIRONMENT == "production",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    )

    membership = db.query(WorkspaceMembership).filter(WorkspaceMembership.user_id == user.id).first()
    default_ws_id = membership.workspace_id if membership else ""

    return TokenResponse(
        access_token=new_access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        default_workspace_id=default_ws_id
    )


@router.post("/logout")
def logout(
    response: Response,
    payload: Optional[RefreshRequest] = None,
    current_user: User = Depends(get_current_user),
    agentos_refresh_token: Optional[str] = Cookie(None),
    db: Session = Depends(get_db)
):
    token = (payload.refresh_token if payload else None) or agentos_refresh_token
    if token:
        token_hash = _hash_token(token)
        session = db.query(UserSession).filter(UserSession.refresh_token_hash == token_hash).first()
        if session:
            session.is_revoked = True
            db.commit()

    response.delete_cookie(key="agentos_refresh_token")
    return {"success": True, "message": "Successfully logged out"}


@router.get("/me", response_model=UserProfileResponse)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(WorkspaceMembership).filter(WorkspaceMembership.user_id == current_user.id).first()
    return UserProfileResponse(
        user=UserRead.model_validate(current_user),
        default_workspace_id=membership.workspace_id if membership else None,
        role=membership.role if membership else None
    )


@router.get("/google")
def google_oauth_init():
    """Provides Google OAuth state and authorization URL configuration."""
    state = secrets.token_urlsafe(32)
    client_id = settings.GOOGLE_CLIENT_ID
    redirect_uri = settings.GOOGLE_REDIRECT_URI

    if client_id:
        auth_url = (
            f"https://accounts.google.com/o/oauth2/v2/auth?"
            f"response_type=code&client_id={client_id}&"
            f"redirect_uri={redirect_uri}&"
            f"scope=openid%20email%20profile&state={state}&"
            f"access_type=offline&prompt=consent"
        )
        return {
            "status": "configured",
            "provider": "google",
            "auth_url": auth_url,
            "state": state,
        }

    return {
        "status": "configuration_required",
        "provider": "google",
        "auth_url": None,
        "state": state,
        "note": "Google OAuth requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env for production live OAuth flow."
    }


@router.get("/google/callback", response_model=TokenResponse)
def google_oauth_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    request: Request = None,
    db: Session = Depends(get_db)
):
    """Google OAuth callback handler: exchanges code for profile and issues AgentOS session."""
    if not code:
        raise ValidationError("OAuth authorization code missing")

    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise ValidationError(
            "Google OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET) are not configured on the backend server. "
            "Please configure backend/.env with your Google Cloud Console credentials."
        )

    import httpx
    try:
        # 1. Exchange authorization code for tokens
        token_resp = httpx.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
            timeout=10.0
        )
        if token_resp.status_code != 200:
            raise AuthenticationError(f"Failed to exchange OAuth token with Google: {token_resp.text}")

        token_data = token_resp.json()
        google_access_token = token_data.get("access_token")

        # 2. Fetch authenticated profile
        user_info_resp = httpx.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {google_access_token}"},
            timeout=10.0
        )
        if user_info_resp.status_code != 200:
            raise AuthenticationError("Failed to fetch verified user profile from Google")

        user_info = user_info_resp.json()
        email = user_info.get("email", "").lower()
        sub = user_info.get("sub", "")
        name = user_info.get("name") or email.split("@")[0]

        if not email:
            raise AuthenticationError("Google profile did not contain a valid email address")

        # 3. Find or create user
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                email=email,
                full_name=name,
                is_active=True,
                is_verified=True
            )
            db.add(user)
            db.flush()

            # Create default workspace
            ws_name = f"{name}'s Workspace"
            base_slug = ws_name.lower().replace(" ", "-").replace("'", "")[:40]
            random_suffix = secrets.token_hex(3)
            slug = f"{base_slug}-{random_suffix}"

            workspace = Workspace(name=ws_name, slug=slug, owner_id=user.id)
            db.add(workspace)
            db.flush()

            membership = WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role="owner")
            db.add(membership)

            entitlement = Entitlement(workspace_id=workspace.id, plan_slug="free")
            db.add(entitlement)
        else:
            membership = db.query(WorkspaceMembership).filter(WorkspaceMembership.user_id == user.id).first()
            workspace = db.query(Workspace).filter(Workspace.id == membership.workspace_id).first() if membership else None

        # 4. Record/update OAuth account linkage
        oauth_acc = db.query(OAuthAccount).filter(
            OAuthAccount.provider == "google",
            OAuthAccount.provider_user_id == sub
        ).first()
        if not oauth_acc:
            oauth_acc = OAuthAccount(user_id=user.id, provider="google", provider_user_id=sub)
            db.add(oauth_acc)

        # 5. Issue AgentOS JWT access and refresh tokens
        access_token = create_access_token(subject=user.id)
        refresh_token = create_refresh_token(subject=user.id)

        session = UserSession(
            user_id=user.id,
            refresh_token_hash=_hash_token(refresh_token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        db.add(session)
        db.commit()

        default_ws_id = workspace.id if workspace else ""

        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user_id=user.id,
            email=user.email,
            full_name=user.full_name,
            default_workspace_id=default_ws_id
        )
    except AgentOSError:
        raise
    except Exception as e:
        logger.error(f"Google OAuth callback error: {e}")
        raise AuthenticationError(f"OAuth authentication failed: {str(e)}")
