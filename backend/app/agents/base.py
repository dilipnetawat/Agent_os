from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional, Type
from pydantic import BaseModel
from app.integrations.ai.base import BaseAIProvider


class AgentHandoffPackage(BaseModel):
    """Standardized structured context passed between agents."""
    task_id: str
    objective: str
    stage_index: int
    agent_name: str
    prior_stages_outputs: Dict[str, Any] = {}
    evidence_sources: List[Dict[str, Any]] = []
    constraints: List[str] = []


class AgentExecutionResult(BaseModel):
    """Standardized output produced by every agent."""
    agent_name: str
    success: bool
    data: Dict[str, Any]
    evidence_sources: List[Dict[str, Any]] = []
    tokens_used: int = 0
    requires_approval: bool = False
    approval_description: Optional[str] = None
    approval_parameters: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None


class BaseAgent(ABC):
    """Abstract base class for all specialized AgentOS agents."""

    def __init__(self, ai_provider: BaseAIProvider):
        self.ai = ai_provider

    @property
    @abstractmethod
    def name(self) -> str:
        """Unique agent identifier."""
        pass

    @property
    @abstractmethod
    def title(self) -> str:
        """Human-readable title."""
        pass

    @property
    @abstractmethod
    def role_description(self) -> str:
        """Overview of agent capabilities and operational boundaries."""
        pass

    @abstractmethod
    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        """Execute the agent's specialized workflow."""
        pass
