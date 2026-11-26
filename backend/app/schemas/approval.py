from datetime import datetime
from typing import Any, Dict, Optional
from pydantic import BaseModel, ConfigDict, Field


class ApprovalDecisionRequest(BaseModel):
    decision: str = Field(..., pattern="^(approved|rejected)$")
    reason: Optional[str] = None


class ApprovalRead(BaseModel):
    id: str
    run_id: str
    action_type: str
    description: str
    parameters: Optional[Dict[str, Any]] = None
    status: str
    decided_by_id: Optional[str] = None
    decision_reason: Optional[str] = None
    created_at: datetime
    decided_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
