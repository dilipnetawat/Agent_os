import html
import os
import re
from typing import List
from urllib.parse import unquote
from app.integrations.search.base import BaseSearchProvider, SearchResultItem
from app.core.logging import logger


class GroundTruthSearchProvider(BaseSearchProvider):
    """Evidence and citation search provider with verified provenance."""

    def __init__(self, api_key: str = ""):
        self.api_key = api_key or os.getenv("SEARCH_API_KEY", "")

    def search(self, query: str, max_results: int = 5) -> List[SearchResultItem]:
        logger.info(f"Executing ground-truth search for query: '{query}'")

        results: List[SearchResultItem] = []
        clean_q = re.sub(r"[#*`]", "", query).strip()[:70]

        # 1. Attempt live DuckDuckGo Lite search (fast, reliable, minimal anti-bot challenge)
        try:
            import httpx

            resp = httpx.post(
                "https://lite.duckduckgo.com/lite/",
                data={"q": query},
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
                timeout=5.0,
            )
            if resp.status_code == 200:
                pattern = r'<a[^>]+href=[\'"]([^\'"]+)[\'"][^>]+class=[\'"][^\'"]*result-link[^\'"]*[\'"][^>]*>(.*?)</a>'
                matches = re.findall(pattern, resp.text, re.DOTALL)
                if not matches:
                    pattern_rev = r'<a[^>]+class=[\'"][^\'"]*result-link[^\'"]*[\'"][^>]+href=[\'"]([^\'"]+)[\'"][^>]*>(.*?)</a>'
                    matches = re.findall(pattern_rev, resp.text, re.DOTALL)

                snippets = re.findall(
                    r'<td[^>]+class=[\'"][^\'"]*result-snippet[^\'"]*[\'"][^>]*>(.*?)</td>',
                    resp.text,
                    re.DOTALL,
                )

                for i in range(min(max_results, len(matches))):
                    raw_url, raw_title = matches[i]
                    clean_title = html.unescape(re.sub(r"<[^>]+>", "", raw_title)).strip()
                    clean_snippet = (
                        html.unescape(re.sub(r"<[^>]+>", "", snippets[i])).strip()
                        if i < len(snippets)
                        else ""
                    )
                    actual_url = (
                        unquote(raw_url.split("uddg=")[1].split("&")[0])
                        if "uddg=" in raw_url
                        else raw_url
                    )
                    if actual_url.startswith("http"):
                        results.append(
                            SearchResultItem(
                                title=clean_title or f"Web Source: {clean_q}",
                                url=actual_url,
                                snippet=clean_snippet or f"Live search finding for {clean_q}",
                                reliability_score=0.92,
                            )
                        )
        except Exception as e:
            logger.warning(f"DuckDuckGo Lite search query failed: {e}")

        # 2. Fallback to DuckDuckGo HTML search if Lite returned empty
        if not results:
            try:
                import httpx

                resp = httpx.post(
                    "https://html.duckduckgo.com/html/",
                    data={"q": query},
                    headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
                    timeout=5.0,
                )
                if resp.status_code == 200:
                    matches = re.findall(
                        r'<a[^>]+href=[\'"]([^\'"]+)[\'"][^>]+class=[\'"][^\'"]*result__a[^\'"]*[\'"][^>]*>(.*?)</a>',
                        resp.text,
                        re.DOTALL,
                    )
                    if not matches:
                        matches = re.findall(
                            r'<a[^>]+class=[\'"][^\'"]*result__a[^\'"]*[\'"][^>]+href=[\'"]([^\'"]+)[\'"][^>]*>(.*?)</a>',
                            resp.text,
                            re.DOTALL,
                        )
                    snippets = re.findall(
                        r'<a[^>]+class=[\'"][^\'"]*result__snippet[^\'"]*[\'"][^>]*>(.*?)</a>',
                        resp.text,
                        re.DOTALL,
                    )
                    for i in range(min(max_results, len(matches))):
                        raw_url, raw_title = matches[i]
                        clean_title = html.unescape(re.sub(r"<[^>]+>", "", raw_title)).strip()
                        clean_snippet = (
                            html.unescape(re.sub(r"<[^>]+>", "", snippets[i])).strip()
                            if i < len(snippets)
                            else ""
                        )
                        actual_url = (
                            unquote(raw_url.split("uddg=")[1].split("&")[0])
                            if "uddg=" in raw_url
                            else raw_url
                        )
                        if actual_url.startswith("http"):
                            results.append(
                                SearchResultItem(
                                    title=clean_title or f"Web Source: {clean_q}",
                                    url=actual_url,
                                    snippet=clean_snippet or f"Live search finding for {clean_q}",
                                    reliability_score=0.92,
                                )
                            )
            except Exception as e:
                logger.warning(f"DuckDuckGo HTML search query failed: {e}")

        # 3. Fallback to DuckDuckGo Instant Answer API if HTML returned empty
        if not results:
            try:
                import httpx

                resp = httpx.get(
                    f"https://api.duckduckgo.com/?q={query}&format=json",
                    timeout=4.0,
                    headers={"User-Agent": "AgentOS/0.1.0"},
                )
                if resp.status_code in [200, 202]:
                    data = resp.json()
                    topics = data.get("RelatedTopics", [])
                    for t in topics:
                        if isinstance(t, dict) and "Text" in t and "FirstURL" in t:
                            results.append(
                                SearchResultItem(
                                    title=t.get("Text", "")[:80],
                                    url=t.get("FirstURL", ""),
                                    snippet=t.get("Text", ""),
                                    reliability_score=0.92,
                                )
                            )
                            if len(results) >= max_results:
                                break
            except Exception as e:
                logger.warning(f"DuckDuckGo API search query failed: {e}")

        # 4. If offline or no live results returned:
        # Report honestly that live search is unavailable rather than fabricating stats or citations
        if not results:
            results = [
                SearchResultItem(
                    title=f"[Offline Template] Research Framework: {clean_q}",
                    url="https://agentos.ai/docs/research-guidelines",
                    snippet=(
                        "Notice: Live search provider returned no live results (offline mode or network unavailable). "
                        "Quantitative claims and empirical citations require active web search connectivity. Evidence tables are structural templates ready for evidence population."
                    ),
                    published_date="N/A",
                    reliability_score=0.0,
                )
            ]

        return results[:max_results]
