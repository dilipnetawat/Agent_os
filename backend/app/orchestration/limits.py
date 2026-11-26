from app.core.config import settings
from app.core.exceptions import QuotaExceededError
from app.models.workflow import WorkflowRun


def check_token_budget(run: WorkflowRun, additional_tokens: int = 0) -> None:
    """Enforce task token budget limit."""
    total = (run.token_usage_total or 0) + additional_tokens
    if total > settings.DEFAULT_TASK_TOKEN_BUDGET:
        raise QuotaExceededError(
            message=f"Task token budget exhausted ({total} / {settings.DEFAULT_TASK_TOKEN_BUDGET} tokens)",
            details={"used": total, "budget": settings.DEFAULT_TASK_TOKEN_BUDGET},
        )


def check_retry_limit(retry_count: int) -> None:
    """Enforce max agent retry budget."""
    if retry_count >= settings.MAX_AGENT_RETRY_ATTEMPTS:
        raise QuotaExceededError(
            message=f"Maximum retry attempts exceeded ({settings.MAX_AGENT_RETRY_ATTEMPTS})",
            details={"attempts": retry_count, "limit": settings.MAX_AGENT_RETRY_ATTEMPTS},
        )
