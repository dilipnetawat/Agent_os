import pytest
from app.agents.base import AgentHandoffPackage
from app.agents.planner import PlannerAgent
from app.agents.researcher import ResearcherAgent
from app.agents.analyst import AnalystAgent
from app.agents.developer import DeveloperAgent
from app.agents.writer import WriterAgent
from app.agents.reviewer import ReviewerAgent
from app.integrations.ai.gemini import GeminiProvider


@pytest.fixture
def ai():
    return GeminiProvider()


def test_planner_agent(ai):
    agent = PlannerAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Analyze cloud security solutions in healthcare",
        stage_index=0,
        agent_name="planner"
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "planner"
    assert "stages" in result.data
    assert len(result.data["stages"]) >= 2
    assert result.tokens_used > 0


def test_researcher_agent(ai):
    agent = ResearcherAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Research AI education in India",
        stage_index=1,
        agent_name="researcher"
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "researcher"
    assert len(result.data["key_findings"]) > 0
    assert len(result.evidence_sources) > 0


def test_analyst_agent(ai):
    agent = AnalystAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Analyze AI education in India",
        stage_index=2,
        agent_name="analyst",
        prior_stages_outputs={"researcher": {"key_findings": ["Foundations laid"]}}
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "analyst"
    assert len(result.data["competitors"]) > 0
    assert len(result.data["market_gaps"]) > 0
    assert len(result.data["risks"]) > 0


def test_developer_agent(ai):
    agent = DeveloperAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Design an AI tutoring platform",
        stage_index=3,
        agent_name="developer"
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "developer"
    assert len(result.data["tech_stack"]) > 0
    assert len(result.data["database_schema"]) > 0


def test_writer_agent(ai):
    agent = WriterAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Write startup report",
        stage_index=4,
        agent_name="writer",
        prior_stages_outputs={"analyst": {"market_gaps": ["Personalization"]}}
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "writer"
    assert len(result.data["deliverable_markdown"]) > 50


def test_reviewer_agent(ai):
    agent = ReviewerAgent(ai)
    package = AgentHandoffPackage(
        task_id="task-1",
        objective="Verify report",
        stage_index=5,
        agent_name="reviewer",
        prior_stages_outputs={"writer": {"deliverable_markdown": "# Final Report\nVerified content."}}
    )
    result = agent.execute(package)
    assert result.success is True
    assert result.agent_name == "reviewer"
    assert "passed" in result.data
    assert "score" in result.data
