import os
import sys
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.rate_limit import rate_limiter
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.usage import Plan

# Use in-memory SQLite database for fast, isolated tests
TEST_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db():
    """Create fresh tables for every test function."""
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()

    # Seed baseline plans
    plans = [
        Plan(name="Free", slug="free", max_tasks_per_month=25, token_budget_monthly=100000, max_concurrent_runs=1),
        Plan(name="Starter", slug="starter", max_tasks_per_month=100, token_budget_monthly=500000, max_concurrent_runs=3),
        Plan(name="Pro", slug="pro", max_tasks_per_month=500, token_budget_monthly=2000000, max_concurrent_runs=5),
    ]
    session.add_all(plans)
    session.commit()

    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db):
    """FastAPI TestClient with overridden get_db dependency."""
    rate_limiter.history.clear()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
