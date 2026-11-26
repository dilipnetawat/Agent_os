from sqlalchemy.orm import Session
from app.db.base import Base
from app.db.session import engine
from app.models.usage import Plan
from app.core.logging import logger


def init_db(db: Session) -> None:
    """Create all database tables and seed baseline plans if missing."""
    Base.metadata.create_all(bind=engine)

    # Seed default plans if not present
    existing_plans = db.query(Plan).all()
    if not existing_plans:
        logger.info("Seeding default subscription plans...")
        plans = [
            Plan(name="Free", slug="free", max_tasks_per_month=25, token_budget_monthly=100000, max_concurrent_runs=1),
            Plan(name="Starter", slug="starter", max_tasks_per_month=100, token_budget_monthly=500000, max_concurrent_runs=3),
            Plan(name="Pro", slug="pro", max_tasks_per_month=500, token_budget_monthly=2000000, max_concurrent_runs=5),
        ]
        db.add_all(plans)
        db.commit()
        logger.info("Default plans successfully seeded.")
