from typing import Dict, List, Optional
from fastapi import APIRouter, Request, status
from pydantic import BaseModel, Field
from app.core.rate_limit import enforce_rate_limit
from app.services.chat_service import chat_engine, ChatResponse

router = APIRouter(prefix="/chat", tags=["Help Chatbot"])


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User question or query")
    history: Optional[List[Dict[str, str]]] = Field(None, description="Recent conversation turns")


class ChatMessageResponse(BaseModel):
    reply: str
    suggested_questions: List[str]
    intent: str
    action_url: Optional[str] = None
    action_label: Optional[str] = None


@router.post("", response_model=ChatMessageResponse, status_code=status.HTTP_200_OK)
def chat_with_assistant(payload: ChatMessageRequest, request: Request):
    """Accessible, dedicated AgentOS Help Assistant endpoint."""
    enforce_rate_limit(request, max_requests=40, window_seconds=60, key_prefix="chat_assistant")
    response: ChatResponse = chat_engine.process_message(payload.message)
    return ChatMessageResponse(
        reply=response.reply,
        suggested_questions=response.suggested_questions,
        intent=response.intent,
        action_url=response.action_url,
        action_label=response.action_label,
    )
