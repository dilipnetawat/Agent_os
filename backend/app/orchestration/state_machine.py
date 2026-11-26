from typing import Set


class WorkflowState:
    QUEUED = "queued"
    PLANNING = "planning"
    RUNNING = "running"
    WAITING_PROVIDER = "waiting_provider"
    WAITING_APPROVAL = "waiting_approval"
    REVIEWING = "reviewing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    PAUSED = "paused"


TERMINAL_STATES: Set[str] = {
    WorkflowState.COMPLETED,
    WorkflowState.FAILED,
    WorkflowState.CANCELLED,
}

VALID_TRANSITIONS = {
    WorkflowState.QUEUED: {WorkflowState.PLANNING, WorkflowState.CANCELLED},
    WorkflowState.PLANNING: {WorkflowState.RUNNING, WorkflowState.FAILED, WorkflowState.CANCELLED},
    WorkflowState.RUNNING: {
        WorkflowState.RUNNING,
        WorkflowState.WAITING_APPROVAL,
        WorkflowState.WAITING_PROVIDER,
        WorkflowState.REVIEWING,
        WorkflowState.FAILED,
        WorkflowState.CANCELLED,
    },
    WorkflowState.WAITING_APPROVAL: {WorkflowState.RUNNING, WorkflowState.FAILED, WorkflowState.CANCELLED},
    WorkflowState.WAITING_PROVIDER: {WorkflowState.RUNNING, WorkflowState.FAILED, WorkflowState.CANCELLED},
    WorkflowState.REVIEWING: {WorkflowState.COMPLETED, WorkflowState.RUNNING, WorkflowState.FAILED, WorkflowState.CANCELLED},
}


def can_transition(current_state: str, next_state: str) -> bool:
    """Validate whether state machine transition is permitted."""
    if current_state in TERMINAL_STATES:
        return False
    allowed = VALID_TRANSITIONS.get(current_state, set())
    return next_state in allowed
