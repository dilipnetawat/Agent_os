from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.core.exceptions import ConflictError, NotFoundError, PermissionDeniedError
from app.core.permissions import get_current_user, verify_workspace_access
from app.db.session import get_db
from app.models.user import User
from app.models.approval import Approval
from app.models.workflow import AgentRun, ExecutionEvent, WorkflowRun
from app.models.task import Task
from app.schemas.approval import ApprovalDecisionRequest, ApprovalRead

router = APIRouter(prefix="/approvals", tags=["Approvals"])


@router.get("", response_model=List[ApprovalRead])
def list_approvals(
    workspace_id: str = Query(..., description="Workspace ID"),
    status: Optional[str] = Query(None, description="Optional status filter: pending, approved, rejected"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_workspace_access(workspace_id, current_user, db)

    # Join through WorkflowRun and Task to filter by workspace_id
    query = (
        db.query(Approval)
        .join(WorkflowRun, Approval.run_id == WorkflowRun.id)
        .join(Task, WorkflowRun.task_id == Task.id)
        .filter(Task.workspace_id == workspace_id)
    )
    if status:
        query = query.filter(Approval.status == status)

    approvals = query.order_by(Approval.created_at.desc()).all()
    return [ApprovalRead.model_validate(appr) for appr in approvals]


@router.post("/{approval_id}/decision", response_model=ApprovalRead)
def submit_decision(
    approval_id: str,
    payload: ApprovalDecisionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    approval = db.query(Approval).filter(Approval.id == approval_id).first()
    if not approval:
        raise NotFoundError("Approval request not found")

    run = db.query(WorkflowRun).filter(WorkflowRun.id == approval.run_id).first()
    task = db.query(Task).filter(Task.id == run.task_id).first()
    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin"])

    if approval.status != "pending":
        raise ConflictError(f"Approval request is already {approval.status}")

    now = datetime.now(timezone.utc)
    approval.status = payload.decision
    approval.decided_by_id = current_user.id
    approval.decision_reason = payload.reason
    approval.decided_at = now

    # Update WorkflowRun status
    if payload.decision == "approved":
        if not run.plan_json:
            run.status = "planning"
        else:
            run.status = "running"

        waiting_ar = (
            db.query(AgentRun)
            .filter(AgentRun.run_id == run.id, AgentRun.status == "waiting_approval")
            .first()
        )
        if waiting_ar:
            waiting_ar.status = "completed"
            waiting_ar.completed_at = now

        msg = f"User approved action: {approval.action_type}"
    else:
        run.status = "failed"
        run.error_message = f"Action rejected by user: {payload.reason or 'No reason provided'}"
        task.status = "failed"
        msg = f"User rejected action: {approval.action_type}"

    event = ExecutionEvent(
        run_id=run.id,
        event_type="state_change",
        message=msg,
        payload={"decision": payload.decision, "reason": payload.reason}
    )
    db.add(event)
    db.commit()
    db.refresh(approval)

    return ApprovalRead.model_validate(approval)
