import os
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Response, status
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import get_current_user, verify_workspace_access
from app.db.session import get_db
from app.models.user import User
from app.models.artifact import Artifact
from app.schemas.artifact import ArtifactListResponse, ArtifactRead

router = APIRouter(prefix="/artifacts", tags=["Artifacts"])


@router.get("", response_model=ArtifactListResponse)
def list_artifacts(
    workspace_id: str = Query(..., description="Workspace ID"),
    run_id: Optional[str] = Query(None, description="Filter by workflow run"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_workspace_access(workspace_id, current_user, db)

    query = db.query(Artifact).filter(Artifact.workspace_id == workspace_id)
    if run_id:
        query = query.filter(Artifact.run_id == run_id)

    total = query.count()
    artifacts = query.order_by(Artifact.created_at.desc()).offset(skip).limit(limit).all()

    return ArtifactListResponse(
        items=[ArtifactRead.model_validate(a) for a in artifacts],
        total=total
    )


@router.get("/{artifact_id}", response_model=ArtifactRead)
def get_artifact(artifact_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    artifact = db.query(Artifact).filter(Artifact.id == artifact_id).first()
    if not artifact:
        raise NotFoundError("Artifact not found")

    verify_workspace_access(artifact.workspace_id, current_user, db)
    return ArtifactRead.model_validate(artifact)


@router.get("/{artifact_id}/download")
def download_artifact(artifact_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    artifact = db.query(Artifact).filter(Artifact.id == artifact_id).first()
    if not artifact:
        raise NotFoundError("Artifact not found")

    verify_workspace_access(artifact.workspace_id, current_user, db)

    content = artifact.content_text or ""
    # Path traversal protection: ensure file_path resolves strictly within configured storage directory
    if artifact.file_path:
        from app.core.config import settings
        storage_base = os.path.abspath(settings.LOCAL_STORAGE_DIR)
        target_path = os.path.abspath(artifact.file_path)
        if not target_path.startswith(storage_base):
            raise PermissionDeniedError("Artifact storage path traversal violation detected")
        if os.path.exists(target_path):
            try:
                with open(target_path, "r", encoding="utf-8") as f:
                    content = f.read()
            except Exception:
                pass

    safe_title = "".join(c for c in artifact.title if c.isalnum() or c in (" ", "_", "-")).rstrip()
    filename = f"{safe_title.replace(' ', '_')}.md"

    return Response(
        content=content,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
