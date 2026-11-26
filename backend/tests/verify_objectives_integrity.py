import re
import uuid
import sys
from pathlib import Path

# Ensure backend is on sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi.testclient import TestClient
from app.main import app

from unittest.mock import patch
from app.integrations.search.base import SearchResultItem

def run_integrity_evaluation(client, ws_id, headers, mode_name="Live/Dynamic"):
    test_objectives = [
        "EV adoption in India",
        "Cybersecurity risks in AI agents",
        "Student productivity app",
        "Business proposal for a new SaaS product"
    ]

    # Unverified quantitative metrics that must never be fabricated in offline evaluation
    forbidden_fabricated_metrics = [
        r"\$15B\b", r"\$18\.5B\b", r"\$9\.8B\b", r"\$28B\b", r"\$10B\b"
    ]

    required_labels = [
        "[Template — not AI-generated]",
        "[User-provided information]",
        "[Suggested approach]",
        "[Unverified hypothesis]"
    ]

    print(f"\n=======================================================")
    print(f"EVALUATING 4 OBJECTIVES IN {mode_name.upper()} MODE")
    print(f"=======================================================")

    for obj in test_objectives:
        print(f"\n--- Testing Objective ({mode_name}): '{obj}' ---")
        # Create Task
        t_res = client.post("/api/v1/tasks", json={
            "workspace_id": ws_id,
            "title": f"Test: {obj}",
            "objective": obj,
            "task_type": "research"
        }, headers=headers)
        assert t_res.status_code == 201, f"Task creation failed: {t_res.text}"
        task_id = t_res.json()["id"]

        # Run Task
        run_res = client.post(f"/api/v1/tasks/{task_id}/execute", headers=headers)
        assert run_res.status_code in [200, 201], f"Task execution failed: {run_res.text}"
        run_id = run_res.json().get("run_id") or run_res.json()["id"]

        # Advance through all stages
        step_count = 0
        while True:
            step_count += 1
            adv = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers).json()
            if adv.get("completed"):
                break
            assert step_count <= 10, "Run failed to complete within 10 advance steps"

        # Check Artifact
        arts = client.get(f"/api/v1/artifacts?workspace_id={ws_id}&run_id={run_id}", headers=headers).json()
        assert arts["total"] >= 1, "No artifact was generated"
        artifact = arts["items"][0]
        content = artifact["content_text"]

        # 1. Verify NO fabricated quantitative metrics
        for pat in forbidden_fabricated_metrics:
            matches = re.findall(pat, content, re.IGNORECASE)
            assert not matches, f"Fabrication pattern '{pat}' found in output for objective '{obj}': {matches}"

        # 2. Verify required integrity and provenance labels
        for label in required_labels:
            assert label in content, f"Required label '{label}' missing from output for objective '{obj}'"
        assert "[Data unavailable]" in content or "Data unavailable" in content, \
            f"Data unavailable notice missing from output for objective '{obj}'"

        # 3. Check Reviewer Audit honesty
        runs = client.get(f"/api/v1/runs/{run_id}", headers=headers).json()
        agent_runs = runs["agent_runs"]
        reviewer_run = next(ar for ar in agent_runs if ar["agent_name"] == "reviewer")
        audit_data = reviewer_run["output_data"]

        assert audit_data["score"] == 0.0, f"Score should be 0.0 in offline mode, got {audit_data['score']}"
        assert "Template Structure Checked" in audit_data["compliance_with_objective"]
        assert "Not Fact-Verified" in audit_data["compliance_with_objective"]
        assert "Live AI Review Unavailable" in audit_data["evidence_audit"]

        # 4. Check Research Sources (Strict format, scheme, and offline/live labeling)
        researcher_run = next(ar for ar in agent_runs if ar["agent_name"] == "researcher")
        evidence = researcher_run.get("evidence_sources", [])
        assert len(evidence) > 0, f"No evidence sources recorded for objective '{obj}'"

        for ev in evidence:
            url = ev.get("url", "")
            title = ev.get("title", "")
            # Validate URL format and HTTP/HTTPS scheme
            assert url.startswith("http://") or url.startswith("https://"), f"Invalid URL scheme: '{url}'"
            assert re.match(r"^https?://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", url), f"Malformed URL format: '{url}'"
            assert title.strip(), "Evidence title must not be empty"

            # Check proper offline fallback vs live search labeling
            is_offline_source = ("agentos.ai/docs" in url) or ("[offline template]" in title.lower())
            if is_offline_source:
                assert ev.get("reliability") == "unverified" or ev.get("reliability_score", 0.0) == 0.0, \
                    f"Offline fallback citation must be labeled unverified (0.0): {ev}"
            else:
                # Live search result must carry legitimate external domain & valid reliability rating
                assert ev.get("reliability") in ["high", "medium"] or ev.get("reliability_score", 0.0) > 0.0, \
                    f"Live search source must carry high/medium reliability score: {ev}"

        print(f" -> PASSED ({mode_name}): '{obj}' ({len(evidence)} sources verified, score=0.0, provenance intact).")


def test_four_objectives_strict_offline_mode():
    """Verify all 4 objectives in guaranteed strict offline mode (no live search queries)."""
    client = TestClient(app)
    uid = uuid.uuid4().hex[:8]
    reg = client.post("/api/v1/auth/register", json={
        "email": f"offline_eval_{uid}@agentos.ai",
        "password": "StrongPassword123!",
        "full_name": "Strict Offline Evaluator",
        "workspace_name": "Offline Workspace"
    })
    assert reg.status_code == 201
    user_data = reg.json()
    headers = {"Authorization": f"Bearer {user_data['access_token']}"}
    ws_id = user_data["default_workspace_id"]

    def mock_offline_search(query, max_results=5):
        clean_q = re.sub(r"[#*`]", "", query).strip()[:50]
        return [
            SearchResultItem(
                title=f"[Offline Template] Research Framework: {clean_q}",
                url="https://agentos.ai/docs/research-guidelines",
                snippet="Notice: Offline mode active. Live empirical web search was not executed.",
                reliability_score=0.0,
            )
        ]

    with patch("app.integrations.search.provider.GroundTruthSearchProvider.search", side_effect=mock_offline_search):
        run_integrity_evaluation(client, ws_id, headers, mode_name="Strict Offline")


def test_four_objectives_live_search_integrity():
    """Verify all 4 objectives with actual search provider (live external search when online)."""
    client = TestClient(app)
    uid = uuid.uuid4().hex[:8]
    reg = client.post("/api/v1/auth/register", json={
        "email": f"live_eval_{uid}@agentos.ai",
        "password": "StrongPassword123!",
        "full_name": "Live Search Evaluator",
        "workspace_name": "Live Search Workspace"
    })
    assert reg.status_code == 201
    user_data = reg.json()
    headers = {"Authorization": f"Bearer {user_data['access_token']}"}
    ws_id = user_data["default_workspace_id"]

    run_integrity_evaluation(client, ws_id, headers, mode_name="Live Search")


if __name__ == "__main__":
    test_four_objectives_strict_offline_mode()
    test_four_objectives_live_search_integrity()
    print("\n" + "=" * 60)
    print("ALL 4 OBJECTIVES PASSED BOTH OFFLINE AND LIVE INTEGRITY VERIFICATION!")
    print("=" * 60)
