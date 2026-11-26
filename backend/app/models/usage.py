from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.db.session import Base
from app.models.user import generate_uuid, utc_now


class UsageRecord(Base):
    __tablename__ = "usage_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    metric = Column(String(50), nullable=False)  # tokens, agent_invocations, search_queries
    quantity = Column(Integer, default=0, nullable=False)
    recorded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    # Relationships
    workspace = relationship("Workspace", back_populates="usage_records")


class Plan(Base):
    __tablename__ = "plans"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), nullable=False)  # Free, Starter, Pro
    slug = Column(String(50), unique=True, nullable=False)
    max_tasks_per_month = Column(Integer, default=100, nullable=False)
    token_budget_monthly = Column(Integer, default=500000, nullable=False)
    max_concurrent_runs = Column(Integer, default=2, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Entitlement(Base):
    __tablename__ = "entitlements"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), unique=True, nullable=False)
    plan_slug = Column(String(50), default="free", nullable=False)
    starts_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)
