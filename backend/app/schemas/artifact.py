from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class ArtifactRead(BaseModel):
    id: str
    workspace_id: str
    run_id: str
    title: str
    artifact_type: str
    content_format: str
    content_text: Optional[str] = None
    size_bytes: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ArtifactListResponse(BaseModel):
    items: List[ArtifactRead]
    total: int
