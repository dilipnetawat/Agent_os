from typing import Any, Dict, List
from pydantic import BaseModel
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest


class WriterCitation(BaseModel):
    title: str
    url: str


class WriterOutputSchema(BaseModel):
    title: str
    executive_summary: str
    deliverable_markdown: str
    citations_preserved: List[WriterCitation] = []


class WriterAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "writer"

    @property
    def title(self) -> str:
        return "Executive Deliverable & Content Synthesizer"

    @property
    def role_description(self) -> str:
        return "Synthesizes research, analysis, and architecture into publication-grade Markdown reports."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        prior = package.prior_stages_outputs

        system_instruction = (
            "You are the Executive Lead Author for AgentOS. Synthesize all upstream findings "
            "(research, market analysis, systems architecture) into a comprehensive, highly professional, "
            "publication-grade executive report formatted in GitHub Flavored Markdown. "
            "Strictly preserve verified citations and evidence URLs."
        )

        prompt = (
            f"Objective:\n{package.objective}\n\n"
            f"Upstream Workforce Findings:\n{prior}\n\n"
            f"Produce the complete final deliverable."
        )

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.3,
            max_output_tokens=4096,
        )

        deliverable: WriterOutputSchema = self.ai.generate_structured(req, WriterOutputSchema)

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=deliverable.model_dump(),
            tokens_used=1100,
        )
