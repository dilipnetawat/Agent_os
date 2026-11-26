from typing import Dict, List, Optional
from app.agents.base import BaseAgent
from app.agents.planner import PlannerAgent
from app.agents.researcher import ResearcherAgent
from app.agents.analyst import AnalystAgent
from app.agents.developer import DeveloperAgent
from app.agents.writer import WriterAgent
from app.agents.reviewer import ReviewerAgent
from app.integrations.ai.gemini import GeminiProvider


class AgentRegistry:
    """Central registry managing workforce agent lifecycle and discovery."""

    def __init__(self, ai_provider: Optional[GeminiProvider] = None):
        self.ai = ai_provider or GeminiProvider()
        self._agents: Dict[str, BaseAgent] = {}
        self._register_defaults()

    def _register_defaults(self) -> None:
        agents = [
            PlannerAgent(self.ai),
            ResearcherAgent(self.ai),
            AnalystAgent(self.ai),
            DeveloperAgent(self.ai),
            WriterAgent(self.ai),
            ReviewerAgent(self.ai),
        ]
        for a in agents:
            self._agents[a.name.lower()] = a

    def get_agent(self, name: str) -> Optional[BaseAgent]:
        return self._agents.get(name.lower())

    def list_agents(self) -> List[BaseAgent]:
        return list(self._agents.values())


# Singleton instance
agent_registry = AgentRegistry()
