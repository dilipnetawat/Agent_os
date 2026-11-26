from abc import ABC, abstractmethod
from typing import List, Optional
from pydantic import BaseModel, HttpUrl


class SearchResultItem(BaseModel):
    title: str
    url: str
    snippet: str
    published_date: Optional[str] = None
    reliability_score: float = 0.95


class BaseSearchProvider(ABC):
    """Abstract interface for external ground-truth search and citation providers."""

    @abstractmethod
    def search(self, query: str, max_results: int = 5) -> List[SearchResultItem]:
        """Execute a web or ground-truth search query and return evidence items."""
        pass
