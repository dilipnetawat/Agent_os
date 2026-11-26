import secrets
from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import get_current_user, verify_workspace_access
from app.db.session import get_db
from app.models.user import User
from app.models.workspace import Workspace, WorkspaceMembership
from app.models.usage import Entitlement
from app.schemas.workspace import WorkspaceCreate, WorkspaceMemberRead, WorkspaceRead, WorkspaceUpdate

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=List[WorkspaceRead])
def list_workspaces(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    memberships = db.query(WorkspaceMembership).filter(WorkspaceMembership.user_id == current_user.id).all()
    results = []
    for m in memberships:
        ws = db.query(Workspace).filter(Workspace.id == m.workspace_id).first()
        if ws:
            ws_read = WorkspaceRead.model_validate(ws)
            ws_read.role = m.role
            results.append(ws_read)
    return results


@router.post("", response_model=WorkspaceRead, status_code=status.HTTP_201_CREATED)
def create_workspace(payload: WorkspaceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    base_slug = payload.name.lower().replace(" ", "-").replace("'", "")[:40]
    random_suffix = secrets.token_hex(3)
    slug = f"{base_slug}-{random_suffix}"

    workspace = Workspace(
        name=payload.name,
        slug=slug,
        owner_id=current_user.id
    )
    db.add(workspace)
    db.flush()

    membership = WorkspaceMembership(
        workspace_id=workspace.id,
        user_id=current_user.id,
        role="owner"
    )
    db.add(membership)

    entitlement = Entitlement(
        workspace_id=workspace.id,
        plan_slug="free"
    )
    db.add(entitlement)
    db.commit()

    ws_read = WorkspaceRead.model_validate(workspace)
    ws_read.role = "owner"
    return ws_read


@router.get("/{workspace_id}", response_model=WorkspaceRead)
def get_workspace(workspace_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = verify_workspace_access(workspace_id, current_user, db)
    workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not workspace:
        raise NotFoundError("Workspace not found")

    ws_read = WorkspaceRead.model_validate(workspace)
    ws_read.role = membership.role
    return ws_read


@router.patch("/{workspace_id}", response_model=WorkspaceRead)
def update_workspace(
    workspace_id: str,
    payload: WorkspaceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    membership = verify_workspace_access(workspace_id, current_user, db, allowed_roles=["owner", "admin"])
    workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not workspace:
        raise NotFoundError("Workspace not found")

    if payload.name:
        workspace.name = payload.name

    db.commit()
    db.refresh(workspace)

    ws_read = WorkspaceRead.model_validate(workspace)
    ws_read.role = membership.role
    return ws_read
