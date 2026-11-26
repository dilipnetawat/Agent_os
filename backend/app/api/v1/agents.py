from typing import List
from fastapi import APIRouter, Depends
from app.core.exceptions import NotFoundError
from app.core.permissions import get_current_user
from app.models.user import User
from app.schemas.agent import AgentDetail, AgentSummary

router = APIRouter(prefix="/agents", tags=["Agents"])

AGENTS_METADATA = [
    {
        "id": "planner",
        "name": "Planner",
        "title": "Workforce Architect & Orchestration Planner",
        "role_description": "Analyzes complex user objectives, breaks them down into ordered stages, selects appropriate specialized agents, and defines constraints.",
        "capabilities": ["Objective decomposition", "Agent selection", "Milestone scheduling", "Prerequisite validation"],
        "icon": "Compass",
        "system_prompt_summary": "Expert project planner and workforce orchestrator. Produces valid JSON execution plans without hallucinating unneeded dependencies.",
        "input_contract": {"type": "object", "properties": {"objective": {"type": "string"}, "available_agents": {"type": "array"}}},
        "output_contract": {"type": "object", "properties": {"summary": {"type": "string"}, "stages": {"type": "array"}}}
    },
    {
        "id": "researcher",
        "name": "Researcher",
        "title": "Ground-Truth Intelligence & Evidence Collector",
        "role_description": "Conducts multi-angle investigative research, verifies facts, extracts reliable data points, and tracks verifiable citations with URLs.",
        "capabilities": ["Web grounding", "Fact extraction", "Source provenance tracking", "Assumption separation"],
        "icon": "Search",
        "system_prompt_summary": "Truth-seeking investigator. Grounds all claims with real sources and explicitly separates facts from unverified assumptions.",
        "input_contract": {"type": "object", "properties": {"topic": {"type": "string"}, "focus_areas": {"type": "array"}}},
        "output_contract": {"type": "object", "properties": {"findings": {"type": "array"}, "sources": {"type": "array"}}}
    },
    {
        "id": "analyst",
        "name": "Analyst",
        "title": "Strategic Market & Quantitative Analyst",
        "role_description": "Evaluates research data, analyzes competitive moats, identifies market opportunities, calculates TAM/SAM, and assesses systemic risks.",
        "capabilities": ["Competitive matrix", "Risk quantification", "Gap analysis", "Strategic synthesis"],
        "icon": "BarChart3",
        "system_prompt_summary": "Rigorous quantitative and strategic analyst. Translates raw facts into clear market opportunities, risks, and trade-offs.",
        "input_contract": {"type": "object", "properties": {"research_findings": {"type": "array"}}},
        "output_contract": {"type": "object", "properties": {"competitors": {"type": "array"}, "market_gaps": {"type": "array"}, "risks": {"type": "array"}}}
    },
    {
        "id": "developer",
        "name": "Developer / Architect",
        "title": "Technical Systems Architect & Software Engineer",
        "role_description": "Designs software architectures, data schemas, API contracts, technology stacks, and MVP engineering roadmaps.",
        "capabilities": ["System architecture", "Database modeling", "API design", "MVP roadmap"],
        "icon": "Code2",
        "system_prompt_summary": "Principal software engineer. Creates clean, modern software specifications, architectural diagrams, and implementation steps.",
        "input_contract": {"type": "object", "properties": {"requirements": {"type": "string"}, "domain": {"type": "string"}}},
        "output_contract": {"type": "object", "properties": {"tech_stack": {"type": "array"}, "architecture_overview": {"type": "string"}, "mvp_scope": {"type": "array"}}}
    },
    {
        "id": "writer",
        "name": "Writer",
        "title": "Executive Deliverable & Content Synthesizer",
        "role_description": "Crafts professional, publication-ready reports, executive summaries, and documentation with embedded evidence citations.",
        "capabilities": ["Executive reporting", "Markdown formatting", "Citation preservation", "Tone adaptation"],
        "icon": "FileText",
        "system_prompt_summary": "Professional executive author. Compiles findings, analyses, and technical plans into cohesive, engaging deliverables.",
        "input_contract": {"type": "object", "properties": {"objective": {"type": "string"}, "sections": {"type": "object"}}},
        "output_contract": {"type": "object", "properties": {"title": {"type": "string"}, "deliverable_markdown": {"type": "string"}}}
    },
    {
        "id": "reviewer",
        "name": "Reviewer",
        "title": "Independent Quality Assurance & Verification Auditor",
        "role_description": "Audits deliverables against the original objective, verifies factual consistency, checks completeness, and issues revision directives.",
        "capabilities": ["Objective compliance audit", "Hallucination detection", "Evidence verification", "Targeted revisions"],
        "icon": "CheckCircle2",
        "system_prompt_summary": "Strict, impartial auditor. Evaluates deliverables with zero bias and requires revisions if claims lack evidence or quality standards fail.",
        "input_contract": {"type": "object", "properties": {"objective": {"type": "string"}, "deliverable": {"type": "string"}}},
        "output_contract": {"type": "object", "properties": {"passed": {"type": "boolean"}, "score": {"type": "number"}, "issues": {"type": "array"}}}
    }
]


@router.get("", response_model=List[AgentSummary])
def list_agents(current_user: User = Depends(get_current_user)):
    return [AgentSummary(**agent) for agent in AGENTS_METADATA]


@router.get("/{agent_id}", response_model=AgentDetail)
def get_agent(agent_id: str, current_user: User = Depends(get_current_user)):
    agent = next((a for a in AGENTS_METADATA if a["id"] == agent_id.lower()), None)
    if not agent:
        raise NotFoundError(f"Agent '{agent_id}' is not registered")
    return AgentDetail(**agent)
