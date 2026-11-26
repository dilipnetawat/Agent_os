from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session
from app.core.exceptions import ConflictError, NotFoundError, PermissionDeniedError
from app.core.permissions import get_current_user, verify_workspace_access
from app.core.rate_limit import enforce_rate_limit
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task
from app.models.workflow import AgentRun, ExecutionEvent, WorkflowRun
from app.models.approval import Approval
from app.schemas.workflow import (
    AdvanceRunResponse,
    AgentRunRead,
    ExecutionEventRead,
    RunDetailResponse,
    WorkflowRunRead
)

router = APIRouter(prefix="/runs", tags=["Execution Runs"])


@router.get("/{run_id}", response_model=RunDetailResponse)
def get_run(run_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id).first()
    if not run:
        raise NotFoundError("Workflow run not found")

    task = db.query(Task).filter(Task.id == run.task_id).first()
    if not task:
        raise NotFoundError("Parent task not found")

    verify_workspace_access(task.workspace_id, current_user, db)

    agent_runs = db.query(AgentRun).filter(AgentRun.run_id == run.id).order_by(AgentRun.step_index).all()
    events = db.query(ExecutionEvent).filter(ExecutionEvent.run_id == run.id).order_by(ExecutionEvent.created_at.asc()).all()

    pending_approval = (
        db.query(Approval)
        .filter(Approval.run_id == run.id, Approval.status == "pending")
        .first()
    )

    return RunDetailResponse(
        run=WorkflowRunRead.model_validate(run),
        agent_runs=[AgentRunRead.model_validate(ar) for ar in agent_runs],
        events=[ExecutionEventRead.model_validate(ev) for ev in events],
        pending_approval_id=pending_approval.id if pending_approval else None
    )


@router.post("/{run_id}/cancel", response_model=WorkflowRunRead)
def cancel_run(run_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id).first()
    if not run:
        raise NotFoundError("Workflow run not found")

    task = db.query(Task).filter(Task.id == run.task_id).first()
    if not task:
        raise NotFoundError("Parent task not found")

    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    if run.status in ["completed", "failed", "cancelled"]:
        raise ConflictError(f"Cannot cancel a run that is already {run.status}")

    run.status = "cancelled"
    run.completed_at = datetime.now(timezone.utc)
    task.status = "cancelled"

    event = ExecutionEvent(
        run_id=run.id,
        event_type="state_change",
        message="Workflow execution cancelled by user request",
        payload={"previous_status": run.status, "new_status": "cancelled"}
    )
    db.add(event)
    db.commit()
    db.refresh(run)

    return WorkflowRunRead.model_validate(run)


@router.post("/{run_id}/advance", response_model=AdvanceRunResponse)
def advance_run(run_id: str, request: Request, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    enforce_rate_limit(request, max_requests=60, window_seconds=60, key_prefix="run_adv")
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id).first()
    if not run:
        raise NotFoundError("Workflow run not found")

    task = db.query(Task).filter(Task.id == run.task_id).first()
    if not task:
        raise NotFoundError("Parent task not found")

    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    # Delegate to Orchestration Engine (imported dynamically to decouple dependencies)
    from app.orchestration.engine import OrchestrationEngine
    engine = OrchestrationEngine(db)
    result = engine.advance(run)

    return result


@router.post("/{run_id}/retry", response_model=WorkflowRunRead)
def retry_run(run_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id).first()
    if not run:
        raise NotFoundError("Workflow run not found")

    task = db.query(Task).filter(Task.id == run.task_id).first()
    if not task:
        raise NotFoundError("Parent task not found")

    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    if run.status not in ["failed", "cancelled"]:
        raise ConflictError("Only failed or cancelled runs can be retried")

    from app.orchestration.limits import check_retry_limit
    check_retry_limit(run.retry_count or 0)

    run.retry_count = (run.retry_count or 0) + 1
    run.status = "queued"
    run.error_message = None
    task.status = "running"

    event = ExecutionEvent(
        run_id=run.id,
        event_type="state_change",
        message="Workflow run reset to queued for retry",
        payload={"action": "retry"}
    )
    db.add(event)
    db.commit()
    db.refresh(run)

    return WorkflowRunRead.model_validate(run)


@router.get("/{run_id}/events", response_model=List[ExecutionEventRead])
def get_run_events(
    run_id: str,
    since_id: Optional[str] = Query(None, description="Optional cursor to get events after a given ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id).first()
    if not run:
        raise NotFoundError("Workflow run not found")

    task = db.query(Task).filter(Task.id == run.task_id).first()
    verify_workspace_access(task.workspace_id, current_user, db)

    query = db.query(ExecutionEvent).filter(ExecutionEvent.run_id == run.id).order_by(ExecutionEvent.created_at.asc())
    events = query.all()

    return [ExecutionEventRead.model_validate(ev) for ev in events]
