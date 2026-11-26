from abc import ABC, abstractmethod
from typing import Any, Dict, Optional, Type, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T", bound=BaseModel)


class AICompletionRequest(BaseModel):
    prompt: str
    system_instruction: Optional[str] = None
    response_schema: Optional[Type[BaseModel]] = None
    temperature: float = 0.2
    max_output_tokens: int = 4096


class AICompletionResponse(BaseModel):
    content: str
    structured_data: Optional[Dict[str, Any]] = None
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    model_name: str


class BaseAIProvider(ABC):
    """Abstract provider interface for multi-model AI integrations."""

    @abstractmethod
    def generate_completion(self, request: AICompletionRequest) -> AICompletionResponse:
        """Generate text completion from model."""
        pass

    @abstractmethod
    def generate_structured(self, request: AICompletionRequest, schema: Type[T]) -> T:
        """Generate structured output adhering to a validated Pydantic schema."""
        pass
