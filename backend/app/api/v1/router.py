from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.workspaces import router as workspaces_router
from app.api.v1.tasks import router as tasks_router
from app.api.v1.runs import router as runs_router
from app.api.v1.agents import router as agents_router
from app.api.v1.approvals import router as approvals_router
from app.api.v1.artifacts import router as artifacts_router
from app.api.v1.usage import router as usage_router
from app.api.v1.chat import router as chat_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(workspaces_router)
api_router.include_router(tasks_router)
api_router.include_router(runs_router)
api_router.include_router(agents_router)
api_router.include_router(approvals_router)
api_router.include_router(artifacts_router)
api_router.include_router(usage_router)
api_router.include_router(chat_router)
