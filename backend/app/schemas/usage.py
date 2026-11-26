from typing import Dict, List, Optional
from pydantic import BaseModel


class MetricUsage(BaseModel):
    metric: str
    used: int
    limit: int
    unit: str


class UsageSummaryResponse(BaseModel):
    workspace_id: str
    plan_slug: str
    metrics: List[MetricUsage]


class LimitsResponse(BaseModel):
    plan_slug: str
    max_tasks_per_month: int
    token_budget_monthly: int
    max_concurrent_runs: int
    used_tasks_this_month: int
    used_tokens_this_month: int
