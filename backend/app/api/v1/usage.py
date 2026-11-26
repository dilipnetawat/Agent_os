from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.permissions import get_current_user, verify_workspace_access
from app.db.session import get_db
from app.models.user import User
from app.models.usage import Entitlement, Plan, UsageRecord
from app.models.task import Task
from app.models.workflow import WorkflowRun
from app.schemas.usage import LimitsResponse, MetricUsage, UsageSummaryResponse

router = APIRouter(prefix="/usage", tags=["Usage & Limits"])


@router.get("", response_model=UsageSummaryResponse)
def get_usage(
    workspace_id: str = Query(..., description="Workspace ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_workspace_access(workspace_id, current_user, db)

    entitlement = db.query(Entitlement).filter(Entitlement.workspace_id == workspace_id).first()
    plan_slug = entitlement.plan_slug if entitlement else "free"
    plan = db.query(Plan).filter(Plan.slug == plan_slug).first()

    # Calculate actual usage
    total_tokens = (
        db.query(func.coalesce(func.sum(WorkflowRun.token_usage_total), 0))
        .join(Task, WorkflowRun.task_id == Task.id)
        .filter(Task.workspace_id == workspace_id)
        .scalar()
    ) or 0

    total_tasks = db.query(Task).filter(Task.workspace_id == workspace_id).count()

    max_tokens = plan.token_budget_monthly if plan else 100000
    max_tasks = plan.max_tasks_per_month if plan else 25

    metrics = [
        MetricUsage(metric="Tokens Used", used=int(total_tokens), limit=max_tokens, unit="tokens"),
        MetricUsage(metric="Tasks Created", used=int(total_tasks), limit=max_tasks, unit="tasks"),
    ]

    return UsageSummaryResponse(
        workspace_id=workspace_id,
        plan_slug=plan_slug,
        metrics=metrics
    )


@router.get("/limits", response_model=LimitsResponse)
def get_limits(
    workspace_id: str = Query(..., description="Workspace ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_workspace_access(workspace_id, current_user, db)

    entitlement = db.query(Entitlement).filter(Entitlement.workspace_id == workspace_id).first()
    plan_slug = entitlement.plan_slug if entitlement else "free"
    plan = db.query(Plan).filter(Plan.slug == plan_slug).first()

    total_tasks = db.query(Task).filter(Task.workspace_id == workspace_id).count()
    total_tokens = (
        db.query(func.coalesce(func.sum(WorkflowRun.token_usage_total), 0))
        .join(Task, WorkflowRun.task_id == Task.id)
        .filter(Task.workspace_id == workspace_id)
        .scalar()
    ) or 0

    return LimitsResponse(
        plan_slug=plan_slug,
        max_tasks_per_month=plan.max_tasks_per_month if plan else 25,
        token_budget_monthly=plan.token_budget_monthly if plan else 100000,
        max_concurrent_runs=plan.max_concurrent_runs if plan else 1,
        used_tasks_this_month=int(total_tasks),
        used_tokens_this_month=int(total_tokens)
    )
