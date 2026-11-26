from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.agents.registry import agent_registry
from app.agents.base import AgentHandoffPackage
from app.core.exceptions import ExecutionError, NotFoundError
from app.core.logging import logger
from app.models.task import Task
from app.models.workflow import AgentRun, ExecutionEvent, WorkflowRun
from app.models.approval import Approval
from app.models.artifact import Artifact
from app.models.usage import UsageRecord
from app.orchestration.execution_context import build_handoff_package
from app.orchestration.limits import check_token_budget
from app.orchestration.policies import evaluate_action_policy
from app.orchestration.state_machine import TERMINAL_STATES, WorkflowState
from app.schemas.workflow import AdvanceRunResponse


class OrchestrationEngine:
    """Enterprise state machine and agent coordination engine for AgentOS."""

    def __init__(self, db: Session):
        self.db = db

    def advance(self, run: WorkflowRun) -> AdvanceRunResponse:
        """Advance the workflow run through its lifecycle states."""
        if run.status in TERMINAL_STATES:
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=True,
                message=f"Workflow is already in terminal state: {run.status}",
            )

        task = self.db.query(Task).filter(Task.id == run.task_id).first()
        if not task:
            raise NotFoundError(f"Parent task {run.task_id} not found")

        # Handle waiting_approval state
        if run.status == WorkflowState.WAITING_APPROVAL:
            pending_appr = (
                self.db.query(Approval)
                .filter(Approval.run_id == run.id, Approval.status == "pending")
                .first()
            )
            if pending_appr:
                return AdvanceRunResponse(
                    run_id=run.id,
                    status=run.status,
                    current_step_index=run.current_step_index,
                    completed=False,
                    requires_approval=True,
                    message=f"Workflow paused awaiting human approval for: '{pending_appr.description}'",
                )
            # If resolved, resume running or planning
            if not run.plan_json:
                run.status = WorkflowState.PLANNING
            else:
                run.status = WorkflowState.RUNNING
            self.db.commit()

        # Transition 1: queued or planning -> execute planning
        if run.status in [WorkflowState.QUEUED, WorkflowState.PLANNING]:
            return self._step_planning(run, task)

        # Transition 2: running -> execute next pending agent
        if run.status == WorkflowState.RUNNING:
            return self._step_running_agent(run, task)

        # Transition 3: reviewing -> independent quality audit
        if run.status == WorkflowState.REVIEWING:
            return self._step_reviewing(run, task)

        return AdvanceRunResponse(
            run_id=run.id,
            status=run.status,
            current_step_index=run.current_step_index,
            completed=False,
            message=f"Current status: {run.status}",
        )

    def _step_planning(self, run: WorkflowRun, task: Task) -> AdvanceRunResponse:
        now = datetime.now(timezone.utc)
        run.status = WorkflowState.PLANNING
        if not run.started_at:
            run.started_at = now
        self._log_event(run.id, "state_change", "Workflow transitioned to planning phase", "planner")
        self.db.commit()

        # Controlled Autonomy Check on objective
        policy = evaluate_action_policy(task.objective)
        if policy.requires_approval:
            existing_appr = (
                self.db.query(Approval)
                .filter(Approval.run_id == run.id)
                .order_by(Approval.created_at.desc())
                .first()
            )
            if not existing_appr:
                approval = Approval(
                    run_id=run.id,
                    action_type=policy.action_type or "external_action",
                    description=policy.description or "User approval required",
                    parameters=policy.parameters,
                    status="pending",
                )
                self.db.add(approval)
                run.status = WorkflowState.WAITING_APPROVAL
                self._log_event(
                    run.id,
                    "approval_needed",
                    f"Controlled autonomy paused execution: {policy.description}",
                    "planner",
                )
                self.db.commit()
                return AdvanceRunResponse(
                    run_id=run.id,
                    status=run.status,
                    current_step_index=run.current_step_index,
                    completed=False,
                    requires_approval=True,
                    message="Objective requires user authorization before proceeding.",
                )
            elif existing_appr.status == "pending":
                run.status = WorkflowState.WAITING_APPROVAL
                self.db.commit()
                return AdvanceRunResponse(
                    run_id=run.id,
                    status=run.status,
                    current_step_index=run.current_step_index,
                    completed=False,
                    requires_approval=True,
                    message="Objective requires user authorization before proceeding.",
                )
            elif existing_appr.status == "rejected":
                run.status = WorkflowState.FAILED
                run.error_message = f"Objective authorization rejected: {existing_appr.decision_reason or 'No reason provided'}"
                self.db.commit()
                return AdvanceRunResponse(
                    run_id=run.id,
                    status=run.status,
                    current_step_index=run.current_step_index,
                    completed=True,
                    message=run.error_message,
                )
            # If existing_appr.status == "approved", user authorized the action; continue planning!

        # Execute Planner Agent
        planner = agent_registry.get_agent("planner")
        if not planner:
            raise ExecutionError("Planner agent not registered")

        handoff = AgentHandoffPackage(
            task_id=task.id,
            objective=task.objective,
            stage_index=0,
            agent_name="planner",
        )
        try:
            plan_result = planner.execute(handoff)
        except Exception as e:
            run.status = WorkflowState.FAILED
            run.error_message = f"Planner failed: {str(e)}"
            self._log_event(run.id, "error", run.error_message, "planner")
            self.db.commit()
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=True,
                message=run.error_message,
            )

        run.plan_json = plan_result.data
        run.status = WorkflowState.RUNNING
        run.current_step_index = 0
        run.token_usage_total += plan_result.tokens_used

        # Record AgentRun for Planner
        planner_ar = AgentRun(
            run_id=run.id,
            agent_name="planner",
            step_index=0,
            status="completed",
            input_data={"objective": task.objective},
            output_data=plan_result.data,
            tokens_used=plan_result.tokens_used,
            started_at=now,
            completed_at=datetime.now(timezone.utc),
        )
        self.db.add(planner_ar)

        # Create AgentRun records for planned pipeline stages
        stages = plan_result.data.get("stages", [])
        for idx, stg in enumerate(stages):
            ar = AgentRun(
                run_id=run.id,
                agent_name=stg.get("agent_name", "researcher"),
                step_index=idx + 1,
                status="pending",
                input_data={"objective": stg.get("objective", task.objective)},
            )
            self.db.add(ar)

        self._log_event(
            run.id,
            "agent_complete",
            f"Planner established {len(stages)} pipeline stages: {[s.get('agent_name') for s in stages]}",
            "planner",
            payload=plan_result.data,
        )
        self._record_usage(task.workspace_id, "tokens", plan_result.tokens_used)
        self.db.commit()

        return AdvanceRunResponse(
            run_id=run.id,
            status=run.status,
            current_step_index=run.current_step_index,
            completed=False,
            message="Planner completed execution plan. Pipeline ready.",
        )

    def _step_running_agent(self, run: WorkflowRun, task: Task) -> AdvanceRunResponse:
        # Check if an agent is already actively running (idempotency lock)
        active_ar = (
            self.db.query(AgentRun)
            .filter(AgentRun.run_id == run.id, AgentRun.status == "running")
            .first()
        )
        if active_ar:
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=False,
                message=f"Stage {active_ar.step_index} ({active_ar.agent_name}) is already actively executing.",
            )

        # Find next pending agent
        pending_runs = (
            self.db.query(AgentRun)
            .filter(AgentRun.run_id == run.id, AgentRun.status == "pending")
            .order_by(AgentRun.step_index.asc())
            .all()
        )

        if not pending_runs:
            # All pipeline stages finished -> transition to reviewing
            run.status = WorkflowState.REVIEWING
            self._log_event(
                run.id,
                "state_change",
                "All assigned agent stages completed. Transitioning to independent review.",
                "reviewer",
            )
            self.db.commit()
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=False,
                message="Pipeline complete. Starting independent verification.",
            )

        current_ar = pending_runs[0]
        agent = agent_registry.get_agent(current_ar.agent_name)
        if not agent:
            raise ExecutionError(f"Agent '{current_ar.agent_name}' not found in registry")

        # Budget Check
        check_token_budget(run)

        # Mark agent running
        now = datetime.now(timezone.utc)
        current_ar.status = "running"
        current_ar.started_at = now
        self._log_event(
            run.id,
            "agent_start",
            f"Stage {current_ar.step_index}: Agent {current_ar.agent_name} started execution",
            current_ar.agent_name,
        )
        self.db.commit()

        # Build structured handoff package
        handoff = build_handoff_package(self.db, run, task, current_ar)

        # Execute Agent
        try:
            result = agent.execute(handoff)
        except Exception as e:
            current_ar.status = "failed"
            current_ar.completed_at = datetime.now(timezone.utc)
            run.status = WorkflowState.FAILED
            run.error_message = f"Agent '{current_ar.agent_name}' execution failed: {str(e)}"
            self._log_event(run.id, "error", run.error_message, current_ar.agent_name)
            self.db.commit()
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=True,
                message=run.error_message,
            )

        # Check controlled autonomy policy on agent execution result
        if result.requires_approval:
            current_ar.status = "waiting_approval"
            approval = Approval(
                run_id=run.id,
                action_type=result.approval_description or "external_action",
                description=result.approval_description or "User approval required for agent action",
                parameters=result.approval_parameters or {},
                status="pending",
            )
            self.db.add(approval)
            run.status = WorkflowState.WAITING_APPROVAL
            self._log_event(
                run.id,
                "approval_needed",
                f"Controlled autonomy paused execution: {approval.description}",
                current_ar.agent_name,
            )
            self.db.commit()
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=False,
                requires_approval=True,
                message=f"Agent '{current_ar.agent_name}' generated an action requiring authorization.",
            )

        # Update AgentRun
        current_ar.status = "completed"
        current_ar.completed_at = datetime.now(timezone.utc)
        current_ar.output_data = result.data
        current_ar.evidence_sources = result.evidence_sources
        current_ar.tokens_used = result.tokens_used

        run.current_step_index = current_ar.step_index
        run.token_usage_total += result.tokens_used

        self._log_event(
            run.id,
            "agent_complete",
            f"Agent {current_ar.agent_name} completed stage {current_ar.step_index}",
            current_ar.agent_name,
            payload=result.data,
        )

        # If Writer Agent completed: Create Artifact deliverable
        if current_ar.agent_name == "writer":
            deliverable_md = result.data.get("deliverable_markdown", "")
            title = result.data.get("title", f"{task.title} Deliverable")
            artifact = Artifact(
                workspace_id=task.workspace_id,
                run_id=run.id,
                title=title,
                artifact_type="report",
                content_format="markdown",
                content_text=deliverable_md,
                size_bytes=len(deliverable_md.encode("utf-8")),
            )
            self.db.add(artifact)
            self._log_event(
                run.id,
                "finding",
                f"Generated final deliverable artifact: '{title}'",
                "writer",
            )

        self._record_usage(task.workspace_id, "tokens", result.tokens_used)
        self.db.commit()

        return AdvanceRunResponse(
            run_id=run.id,
            status=run.status,
            current_step_index=run.current_step_index,
            completed=False,
            message=f"Completed stage {current_ar.step_index}: {current_ar.agent_name}",
        )

    def _step_reviewing(self, run: WorkflowRun, task: Task) -> AdvanceRunResponse:
        reviewer = agent_registry.get_agent("reviewer")
        if not reviewer:
            raise ExecutionError("Reviewer agent not registered")

        check_token_budget(run)

        # Build handoff package containing Writer output
        handoff = build_handoff_package(
            self.db,
            run,
            task,
            AgentRun(run_id=run.id, agent_name="reviewer", step_index=99),
        )

        try:
            audit_result = reviewer.execute(handoff)
        except Exception as e:
            run.status = WorkflowState.FAILED
            run.error_message = f"Reviewer execution failed: {str(e)}"
            self._log_event(run.id, "error", run.error_message, "reviewer")
            self.db.commit()
            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=True,
                message=run.error_message,
            )
        run.token_usage_total += audit_result.tokens_used
        audit_data = audit_result.data

        # Record Reviewer AgentRun
        now = datetime.now(timezone.utc)
        reviewer_ar = AgentRun(
            run_id=run.id,
            agent_name="reviewer",
            step_index=run.current_step_index + 1,
            status="completed",
            input_data={"objective": task.objective},
            output_data=audit_data,
            tokens_used=audit_result.tokens_used,
            started_at=now,
            completed_at=now,
        )
        self.db.add(reviewer_ar)

        passed = audit_data.get("passed", True)

        if passed or run.revision_count >= 2:
            # Audit passed (or reached maximum 2 revision cycles)
            run.status = WorkflowState.COMPLETED
            run.completed_at = now
            task.status = "completed"

            score = audit_data.get("score", 0.0)
            if isinstance(score, (int, float)) and score > 0:
                msg = (
                    f"Independent quality assurance audit PASSED with score {score}/10. "
                    "Deliverable verified against objective and evidence."
                )
            else:
                msg = "Workflow completed. Deliverable structure and schema validated (Offline Template Mode — Not Fact-Verified)."
            if not passed and run.revision_count >= 2:
                msg = (
                    "Independent audit reached maximum revision cycles (2). Final deliverable accepted with disclosed notes."
                )

            self._log_event(run.id, "state_change", msg, "reviewer", payload=audit_data)
            self._record_usage(task.workspace_id, "tokens", audit_result.tokens_used)
            self.db.commit()

            return AdvanceRunResponse(
                run_id=run.id,
                status=run.status,
                current_step_index=run.current_step_index,
                completed=True,
                message=msg,
            )

        # If audit failed and revision cycles remain (< 2):
        run.revision_count += 1
        run.status = WorkflowState.RUNNING

        # Schedule a targeted revision stage for the writer
        revision_ar = AgentRun(
            run_id=run.id,
            agent_name="writer",
            step_index=reviewer_ar.step_index + 1,
            status="pending",
            input_data={
                "revision_cycle": run.revision_count,
                "directives": audit_data.get("revision_directives", []),
            },
        )
        self.db.add(revision_ar)

        rev_msg = (
            f"Reviewer requested targeted revisions (Cycle {run.revision_count}/2). "
            f"Issues: {audit_data.get('identified_issues', [])}"
        )
        self._log_event(run.id, "state_change", rev_msg, "reviewer", payload=audit_data)
        self._record_usage(task.workspace_id, "tokens", audit_result.tokens_used)
        self.db.commit()

        return AdvanceRunResponse(
            run_id=run.id,
            status=run.status,
            current_step_index=run.current_step_index,
            completed=False,
            message=rev_msg,
        )

    def _log_event(
        self,
        run_id: str,
        event_type: str,
        message: str,
        agent_name: Optional[str] = None,
        payload: Optional[dict] = None,
    ) -> None:
        event = ExecutionEvent(
            run_id=run_id,
            event_type=event_type,
            agent_name=agent_name,
            message=message,
            payload=payload,
        )
        self.db.add(event)

    def _record_usage(self, workspace_id: str, metric: str, quantity: int) -> None:
        rec = UsageRecord(
            workspace_id=workspace_id,
            metric=metric,
            quantity=quantity,
        )
        self.db.add(rec)
