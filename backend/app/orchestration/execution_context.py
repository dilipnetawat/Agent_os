from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.agents.base import AgentHandoffPackage
from app.models.task import Task
from app.models.workflow import AgentRun, WorkflowRun


def build_handoff_package(
    db: Session,
    run: WorkflowRun,
    task: Task,
    next_agent_run: AgentRun
) -> AgentHandoffPackage:
    """Build structured context from prior completed agent runs."""
    completed_runs = (
        db.query(AgentRun)
        .filter(
            AgentRun.run_id == run.id,
            AgentRun.status == "completed",
            AgentRun.step_index < next_agent_run.step_index
        )
        .order_by(AgentRun.step_index.asc())
        .all()
    )

    prior_outputs: Dict[str, Any] = {}
    evidence_sources: List[Dict[str, Any]] = []

    for cr in completed_runs:
        if cr.output_data:
            prior_outputs[cr.agent_name] = cr.output_data
        if cr.evidence_sources:
            evidence_sources.extend(cr.evidence_sources)

    constraints = []
    if run.plan_json and "constraints" in run.plan_json:
        constraints = run.plan_json["constraints"]

    return AgentHandoffPackage(
        task_id=task.id,
        objective=task.objective,
        stage_index=next_agent_run.step_index,
        agent_name=next_agent_run.agent_name,
        prior_stages_outputs=prior_outputs,
        evidence_sources=evidence_sources,
        constraints=constraints,
    )
