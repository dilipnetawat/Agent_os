from typing import Any, Dict, List
from pydantic import BaseModel
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest
from app.integrations.search.provider import GroundTruthSearchProvider


class ResearchCitation(BaseModel):
    title: str
    url: str
    snippet: str
    reliability: str = "high"


class ResearchOutputSchema(BaseModel):
    topic: str
    key_findings: List[str]
    assumptions: List[str]
    conflicts_detected: List[str]
    citations: List[ResearchCitation]


class ResearcherAgent(BaseAgent):
    def __init__(self, ai_provider, search_provider: GroundTruthSearchProvider = None):
        super().__init__(ai_provider)
        self.search = search_provider or GroundTruthSearchProvider()

    @property
    def name(self) -> str:
        return "researcher"

    @property
    def title(self) -> str:
        return "Ground-Truth Intelligence & Evidence Collector"

    @property
    def role_description(self) -> str:
        return "Performs evidence-grounded research, verifies claims, and tracks source provenance."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        # 1. Search for ground-truth facts
        search_results = self.search.search(package.objective, max_results=4)

        citations_context = "\n".join(
            [f"- [{r.title}]({r.url}): {r.snippet}" for r in search_results]
        )

        system_instruction = (
            "You are the Lead Researcher for AgentOS. Your job is to extract grounded, verifiable facts "
            "from the provided search sources. Separate verified facts from unverified assumptions."
        )

        prompt = (
            f"Objective: {package.objective}\n\n"
            f"Evidence Search Findings:\n{citations_context}\n\n"
            f"Compile a structured research report with key findings, assumptions, and citations."
        )

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.2,
            max_output_tokens=3000,
        )

        research_data: ResearchOutputSchema = self.ai.generate_structured(req, ResearchOutputSchema)

        evidence_sources = [
            {"title": c.title, "url": c.url, "snippet": c.snippet, "reliability": c.reliability}
            for c in research_data.citations
        ]

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=research_data.model_dump(),
            evidence_sources=evidence_sources,
            tokens_used=650,
        )
