from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class AgentRunRead(BaseModel):
    id: str
    run_id: str
    agent_name: str
    step_index: int
    status: str
    input_data: Optional[Dict[str, Any]] = None
    output_data: Optional[Dict[str, Any]] = None
    evidence_sources: Optional[List[Dict[str, Any]]] = None
    tokens_used: int = 0
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExecutionEventRead(BaseModel):
    id: str
    run_id: str
    event_type: str
    agent_name: Optional[str] = None
    message: str
    payload: Optional[Dict[str, Any]] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WorkflowRunRead(BaseModel):
    id: str
    task_id: str
    status: str
    plan_json: Optional[Dict[str, Any]] = None
    token_usage_total: int = 0
    current_step_index: int = 0
    revision_count: int = 0
    retry_count: int = 0
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RunDetailResponse(BaseModel):
    run: WorkflowRunRead
    agent_runs: List[AgentRunRead] = []
    events: List[ExecutionEventRead] = []
    pending_approval_id: Optional[str] = None


class AdvanceRunResponse(BaseModel):
    run_id: str
    status: str
    current_step_index: int
    completed: bool
    requires_approval: bool = False
    message: str
