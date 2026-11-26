from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class AgentSummary(BaseModel):
    id: str
    name: str
    title: str
    role_description: str
    capabilities: List[str]
    icon: str


class AgentDetail(AgentSummary):
    system_prompt_summary: str
    input_contract: Dict[str, Any]
    output_contract: Dict[str, Any]
