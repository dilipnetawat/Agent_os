from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest


class ReviewerOutputSchema(BaseModel):
    passed: bool
    score: float
    status_label: Optional[str] = "Template Structure Checked | Not Fact-Verified | Live AI Review Unavailable"
    compliance_with_objective: str
    evidence_audit: str
    identified_issues: List[str] = []
    revision_directives: List[str] = []


class ReviewerAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "reviewer"

    @property
    def title(self) -> str:
        return "Independent Quality Assurance & Verification Auditor"

    @property
    def role_description(self) -> str:
        return "Independently audits final deliverables for objective completeness and factual integrity."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        writer_data = package.prior_stages_outputs.get("writer", {})
        deliverable_text = writer_data.get("deliverable_markdown", "")

        system_instruction = (
            "You are the Independent QA Auditor for AgentOS. Rigorously evaluate the final deliverable against "
            "the original user objective and research evidence. Check for completeness, factual integrity, "
            "and absence of hallucinated claims. If critical sections are missing, fail the audit and specify "
            "targeted revision directives."
        )

        prompt = (
            f"Original Objective:\n{package.objective}\n\n"
            f"Delivered Report:\n{deliverable_text[:3000]}\n\n"
            f"Conduct your independent audit."
        )

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.1,
            max_output_tokens=2048,
        )

        audit: ReviewerOutputSchema = self.ai.generate_structured(req, ReviewerOutputSchema)

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=audit.model_dump(),
            tokens_used=500,
        )
