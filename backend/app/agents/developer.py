from typing import Any, Dict, List
from pydantic import BaseModel
from app.agents.base import AgentExecutionResult, AgentHandoffPackage, BaseAgent
from app.integrations.ai.base import AICompletionRequest


class TableSchema(BaseModel):
    table: str
    columns: List[str]


class EndpointSchema(BaseModel):
    method: str
    path: str
    description: str


class DeveloperOutputSchema(BaseModel):
    tech_stack: List[str]
    architecture_overview: str
    database_schema: List[TableSchema]
    api_endpoints: List[EndpointSchema]
    mvp_timeline_weeks: int


class DeveloperAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "developer"

    @property
    def title(self) -> str:
        return "Technical Systems Architect & Software Engineer"

    @property
    def role_description(self) -> str:
        return "Designs technical architecture, data models, API endpoints, and MVP specifications."

    def execute(self, package: AgentHandoffPackage) -> AgentExecutionResult:
        analysis_output = package.prior_stages_outputs.get("analyst", {})

        system_instruction = (
            "You are the Principal Systems Architect for AgentOS. Design a modern, robust, scalable technical "
            "specification for the MVP satisfying the stated user objective and market gaps."
        )

        prompt = (
            f"Objective: {package.objective}\n\n"
            f"Market Analysis Context:\n{analysis_output}\n\n"
            f"Provide a comprehensive architectural blueprint."
        )

        req = AICompletionRequest(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=0.2,
            max_output_tokens=3000,
        )

        blueprint: DeveloperOutputSchema = self.ai.generate_structured(req, DeveloperOutputSchema)

        return AgentExecutionResult(
            agent_name=self.name,
            success=True,
            data=blueprint.model_dump(),
            tokens_used=750,
        )
