from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from app.db.session import Base
from app.models.user import generate_uuid, utc_now


class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    task_id = Column(String(36), ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), default="queued", nullable=False, index=True)
    # Statuses: queued, planning, running, waiting_provider, waiting_approval, reviewing, completed, failed, cancelled, paused
    plan_json = Column(JSON, nullable=True)  # Structured execution plan from Planner
    token_usage_total = Column(Integer, default=0, nullable=False)
    current_step_index = Column(Integer, default=0, nullable=False)
    revision_count = Column(Integer, default=0, nullable=False)  # Max 2 reviewer iterations
    retry_count = Column(Integer, default=0, nullable=False)  # Max 2 retry attempts
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    # Relationships
    task = relationship("Task", back_populates="runs")
    agent_runs = relationship("AgentRun", back_populates="run", cascade="all, delete-orphan", order_by="AgentRun.step_index")
    events = relationship("ExecutionEvent", back_populates="run", cascade="all, delete-orphan", order_by="ExecutionEvent.created_at")
    approvals = relationship("Approval", back_populates="run", cascade="all, delete-orphan")
    artifacts = relationship("Artifact", back_populates="run", cascade="all, delete-orphan")


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    run_id = Column(String(36), ForeignKey("workflow_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    agent_name = Column(String(50), nullable=False)  # planner, researcher, analyst, developer, writer, reviewer
    step_index = Column(Integer, default=0, nullable=False)
    status = Column(String(50), default="pending", nullable=False)  # pending, running, completed, failed, skipped
    input_data = Column(JSON, nullable=True)
    output_data = Column(JSON, nullable=True)
    evidence_sources = Column(JSON, nullable=True)  # Provenance, citations, and URLs
    tokens_used = Column(Integer, default=0, nullable=False)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    # Relationships
    run = relationship("WorkflowRun", back_populates="agent_runs")


class ExecutionEvent(Base):
    __tablename__ = "execution_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    run_id = Column(String(36), ForeignKey("workflow_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    event_type = Column(String(50), nullable=False)  # state_change, agent_start, agent_complete, finding, evidence, approval_needed, error
    agent_name = Column(String(50), nullable=True)
    message = Column(Text, nullable=False)
    payload = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    # Relationships
    run = relationship("WorkflowRun", back_populates="events")
