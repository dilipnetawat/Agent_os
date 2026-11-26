from typing import Any, Dict, List
from pydantic import BaseModel
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest


class CompetitorItem(BaseModel):
    name: str
    strength: str
    weakness: str


class RiskItem(BaseModel):
    category: str
    description: str
    mitigation: str


class AnalystOutputSchema(BaseModel):
    competitors: List[CompetitorItem]
    market_gaps: List[str]
    target_customers: List[str]
    risks: List[RiskItem]
    tam_sam_som: str


class AnalystAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "analyst"

    @property
    def title(self) -> str:
        return "Strategic Market & Quantitative Analyst"

    @property
    def role_description(self) -> str:
        return "Evaluates competitive matrices, TAM/SAM sizing, market gaps, and risk mitigations."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        research_output = package.prior_stages_outputs.get("researcher", {})

        system_instruction = (
            "You are the Senior Market Analyst for AgentOS. Analyze the research findings and objective. "
            "Synthesize a rigorous competitive landscape, quantify TAM/SAM/SOM, identify structural market gaps, "
            "and articulate clear risks with concrete mitigations."
        )

        prompt = (
            f"Objective: {package.objective}\n\n"
            f"Prior Research Findings:\n{research_output}\n\n"
            f"Generate a strategic analysis report."
        )

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.2,
            max_output_tokens=3000,
        )

        analysis: AnalystOutputSchema = self.ai.generate_structured(req, AnalystOutputSchema)

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=analysis.model_dump(),
            tokens_used=700,
        )
