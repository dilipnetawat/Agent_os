import pytest
from app.core.exceptions import QuotaExceededError
from app.models.workflow import WorkflowRun
from app.orchestration.limits import check_token_budget, check_retry_limit
from app.orchestration.policies import evaluate_action_policy
from app.orchestration.state_machine import can_transition, WorkflowState


def test_token_budget_enforcement():
    run = WorkflowRun(token_usage_total=50000)
    # 50,000 + 10,000 = 60,000 <= 100,000 (passes)
    check_token_budget(run, additional_tokens=10000)

    # Exceeding budget raises QuotaExceededError
    with pytest.raises(QuotaExceededError):
        check_token_budget(run, additional_tokens=60000)


def test_retry_limit_enforcement():
    # 1 retry is allowed
    check_retry_limit(1)

    # 2 or more retries raises QuotaExceededError
    with pytest.raises(QuotaExceededError):
        check_retry_limit(2)


def test_controlled_autonomy_policies():
    # Innocent text: allowed
    d1 = evaluate_action_policy("Please research and analyze market competitors in Asia")
    assert d1.allowed_autonomous is True
    assert d1.requires_approval is False

    # Dispatch email: requires approval
    d2 = evaluate_action_policy("Send email to the listed candidates")
    assert d2.allowed_autonomous is False
    assert d2.requires_approval is True
    assert d2.action_type == "external_message"

    # Social post: requires approval
    d3 = evaluate_action_policy("Publish on twitter the latest product launch announcement")
    assert d3.allowed_autonomous is False
    assert d3.requires_approval is True
    assert d3.action_type == "publish_content"

    # Financial transaction: requires approval
    d4 = evaluate_action_policy("Charge payment for the order")
    assert d4.allowed_autonomous is False
    assert d4.requires_approval is True
    assert d4.action_type == "financial_transaction"


def test_state_machine_transitions():
    assert can_transition(WorkflowState.QUEUED, WorkflowState.PLANNING) is True
    assert can_transition(WorkflowState.PLANNING, WorkflowState.RUNNING) is True
    assert can_transition(WorkflowState.RUNNING, WorkflowState.REVIEWING) is True
    assert can_transition(WorkflowState.REVIEWING, WorkflowState.COMPLETED) is True

    # Terminal state cannot transition to anything
    assert can_transition(WorkflowState.COMPLETED, WorkflowState.RUNNING) is False
    assert can_transition(WorkflowState.FAILED, WorkflowState.PLANNING) is False
