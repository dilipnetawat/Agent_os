from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest


class PlannerStageItem(BaseModel):
    step: int
    agent_name: str = Field(..., description="One of: researcher, analyst, developer, writer")
    objective: str = Field(..., description="Target milestone for this agent")


class PlannerOutputSchema(BaseModel):
    summary: str
    missing_information: List[str] = []
    stages: List[PlannerStageItem]
    constraints: List[str] = []


class PlannerAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "planner"

    @property
    def title(self) -> str:
        return "Workforce Architect & Orchestration Planner"

    @property
    def role_description(self) -> str:
        return "Decomposes user objectives into ordered milestone stages and assigns specialized agents."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        system_instruction = (
            "You are the Lead Workforce Planner for AgentOS. Analyze the user's objective and "
            "decompose it into a sequential execution plan selecting specialized agents "
            "from: researcher, analyst, developer, writer. For complete enterprise execution, plan all four stages "
            "in order: 1) researcher (evidence collection & search), 2) analyst (market sizing, risks & strategy), "
            "3) developer (systems architecture, data schema & API specs), 4) writer (executive deliverable report)."
        )

        prompt = f"Objective:\n{package.objective}\n\nEstablish a structured milestone plan."

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.1,
            max_output_tokens=2048,
        )

        plan: PlannerOutputSchema = self.ai.generate_structured(req, PlannerOutputSchema)

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=plan.model_dump(),
            tokens_used=400,
        )
