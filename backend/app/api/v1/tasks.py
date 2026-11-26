from typing import List, Optional
import re
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session
from app.core.exceptions import ConflictError, NotFoundError, PermissionDeniedError, ValidationError
from app.core.permissions import get_current_user, verify_workspace_access
from app.core.rate_limit import enforce_rate_limit
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task
from app.models.workflow import WorkflowRun, ExecutionEvent
from app.schemas.task import TaskCreate, TaskListResponse, TaskRead, TaskUpdate
from app.schemas.workflow import WorkflowRunRead

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_workspace_access(payload.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    # Disallow conversational greetings and general questions from triggering workforce pipelines
    title_lower = payload.title.strip().lower()
    conversational_patterns = [
        r"^(hi|hello|hey|howdy|hola|greetings)\b",
        r"^how\s+are\s+you",
        r"^what('?s|\s+is)\s+up",
        r"^what\s+is\s+agentos\b",
        r"^explain\s+agentos\b",
    ]
    if any(re.search(p, title_lower) for p in conversational_patterns):
        raise ValidationError(
            f"'{payload.title}' is a conversational message or general question rather than a workforce objective. "
            "The AgentOS Workforce is designed to plan, research, and execute strategic objectives (e.g. 'Research EV market in India' or 'Analyze cybersecurity risks in healthcare'). "
            "To ask questions about AgentOS, please use the AgentOS Assistant."
        )

    task = Task(
        workspace_id=payload.workspace_id,
        created_by_id=current_user.id,
        title=payload.title,
        objective=payload.objective,
        status="draft"
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    return TaskRead.model_validate(task)


@router.get("", response_model=TaskListResponse)
def list_tasks(
    workspace_id: str = Query(..., description="Workspace ID to filter tasks"),
    status: Optional[str] = Query(None, description="Optional status filter"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_workspace_access(workspace_id, current_user, db)

    query = db.query(Task).filter(Task.workspace_id == workspace_id)
    if status:
        query = query.filter(Task.status == status)

    total = query.count()
    tasks = query.order_by(Task.created_at.desc()).offset(skip).limit(limit).all()

    items = []
    for t in tasks:
        item = TaskRead.model_validate(t)
        latest_run = db.query(WorkflowRun).filter(WorkflowRun.task_id == t.id).order_by(WorkflowRun.created_at.desc()).first()
        if latest_run:
            item.latest_run_id = latest_run.id
        items.append(item)

    return TaskListResponse(items=items, total=total)


@router.get("/{task_id}", response_model=TaskRead)
def get_task(task_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise NotFoundError("Task not found")

    verify_workspace_access(task.workspace_id, current_user, db)

    item = TaskRead.model_validate(task)
    latest_run = db.query(WorkflowRun).filter(WorkflowRun.task_id == task.id).order_by(WorkflowRun.created_at.desc()).first()
    if latest_run:
        item.latest_run_id = latest_run.id
    return item


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise NotFoundError("Task not found")

    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    if payload.title is not None:
        task.title = payload.title
    if payload.objective is not None:
        task.objective = payload.objective

    db.commit()
    db.refresh(task)
    return TaskRead.model_validate(task)


@router.post("/{task_id}/execute", response_model=WorkflowRunRead, status_code=status.HTTP_201_CREATED)
def execute_task(task_id: str, request: Request, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    enforce_rate_limit(request, max_requests=30, window_seconds=60, key_prefix="task_exec")
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise NotFoundError("Task not found")

    verify_workspace_access(task.workspace_id, current_user, db, allowed_roles=["owner", "admin", "member"])

    # Prevent duplicate concurrent execution of the same task
    active_run = (
        db.query(WorkflowRun)
        .filter(
            WorkflowRun.task_id == task.id,
            WorkflowRun.status.in_(["queued", "planning", "running", "waiting_approval", "reviewing"])
        )
        .first()
    )
    if active_run:
        raise ConflictError(
            f"An execution run ({active_run.id}) is already actively in progress for this task (status: '{active_run.status}'). "
            "Please cancel or complete the active run before initiating a new one."
        )

    # Create WorkflowRun
    run = WorkflowRun(
        task_id=task.id,
        status="queued",
        current_step_index=0
    )
    db.add(run)
    db.flush()

    task.status = "running"

    # Record initial event
    event = ExecutionEvent(
        run_id=run.id,
        event_type="state_change",
        message=f"Workflow run queued for task: '{task.title}'",
        payload={"task_id": task.id, "status": "queued"}
    )
    db.add(event)
    db.commit()
    db.refresh(run)

    return WorkflowRunRead.model_validate(run)
