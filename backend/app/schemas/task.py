from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class TaskCreate(BaseModel):
    workspace_id: str
    title: str = Field(..., min_length=3, max_length=255)
    objective: str = Field(..., min_length=10, description="Detailed natural language objective for the agent workforce")


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    objective: Optional[str] = Field(None, min_length=10)


class TaskRead(BaseModel):
    id: str
    workspace_id: str
    created_by_id: Optional[str] = None
    title: str
    objective: str
    status: str
    created_at: datetime
    updated_at: datetime
    latest_run_id: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TaskListResponse(BaseModel):
    items: List[TaskRead]
    total: int
