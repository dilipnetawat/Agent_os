import os
import sys
import uuid

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from app.main import app
from app.core.rate_limit import rate_limiter

def run_e2e_audit():
    print("=================================================================")
    print("AGENTOS INDEPENDENT AUDIT: 12-STEP END-TO-END VERIFICATION")
    print("=================================================================")

    rate_limiter.history.clear()
    client = TestClient(app)
    uid = uuid.uuid4().hex[:8]
    u1_email = f"e2e_founder_{uid}@agentos.ai"
    u2_email = f"adversary_{uid}@competitor.com"

    # 1. Register a user
    print("\n[Step 1] Registering User 1 (Founder)...")
    reg1 = client.post("/api/v1/auth/register", json={
        "email": u1_email,
        "password": "StrongPassword123!",
        "full_name": "E2E Founder",
        "workspace_name": "Founders AI Lab"
    })
    assert reg1.status_code == 201, f"Reg failed: {reg1.text}"
    u1_data = reg1.json()
    u1_token = u1_data["access_token"]
    u1_ws_id = u1_data["default_workspace_id"]
    h1 = {"Authorization": f"Bearer {u1_token}"}
    print(f" -> User 1 Registered: {u1_data['email']}, Workspace: {u1_ws_id}")

    # 2. Log in
    print("\n[Step 2] Authenticating via /auth/login...")
    login_res = client.post("/api/v1/auth/login", json={
        "email": u1_email,
        "password": "StrongPassword123!"
    })
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    print(f" -> Login successful. Token issued (expires in {login_res.json()['expires_in']}s).")

    # 3. Access personal workspace
    print("\n[Step 3] Fetching Workspace Details...")
    ws_res = client.get(f"/api/v1/workspaces/{u1_ws_id}", headers=h1)
    assert ws_res.status_code == 200
    ws = ws_res.json()
    assert ws["role"] == "owner"
    print(f" -> Workspace Verified: '{ws['name']}' (slug: {ws['slug']}, role: {ws['role']})")

    # 4. Create a startup research task
    print("\n[Step 4] Creating Startup Intelligence Task...")
    task_res = client.post("/api/v1/tasks", json={
        "workspace_id": u1_ws_id,
        "title": "Indian AI EdTech Startup Opportunity",
        "objective": "Research the AI education market in India and prepare a startup opportunity report with competitors, market gaps, target customers, risks, and an MVP recommendation."
    }, headers=h1)
    assert task_res.status_code == 201
    task = task_res.json()
    task_id = task["id"]
    print(f" -> Task Created: ID={task_id}, Status={task['status']}")

    # 5. Execute Task (Initialize WorkflowRun)
    print("\n[Step 5] Triggering Task Execution...")
    exec_res = client.post(f"/api/v1/tasks/{task_id}/execute", headers=h1)
    assert exec_res.status_code == 201
    run = exec_res.json()
    run_id = run["id"]
    print(f" -> Workflow Run Queued: ID={run_id}, Status={run['status']}")

    # 6. Generate plan through the Planner
    print("\n[Step 6] Advancing State Machine to Planning...")
    adv1 = client.post(f"/api/v1/runs/{run_id}/advance", headers=h1).json()
    assert adv1["status"] == "running"
    run_state = client.get(f"/api/v1/runs/{run_id}", headers=h1).json()
    plan = run_state["run"]["plan_json"]
    print(f" -> Plan established: {len(plan.get('stages', []))} stages: {[s.get('agent_name') for s in plan.get('stages', [])]}")

    # 7. Execute selected agents & retrieve genuine research evidence
    print("\n[Step 7] Executing Pipeline Stages (Researcher, Analyst, Developer, Writer)...")
    completed = False
    for i in range(8):
        adv = client.post(f"/api/v1/runs/{run_id}/advance", headers=h1).json()
        print(f"   Stage Advance {i+1}: status={adv['status']} | msg: {adv['message']}")
        if adv["completed"]:
            completed = True
            break
    assert completed, "Workflow did not reach completion"

    # 8. Retrieve genuine research evidence
    print("\n[Step 8] Verifying Evidence & Research Sources...")
    run_detail = client.get(f"/api/v1/runs/{run_id}", headers=h1).json()
    researcher_run = next(ar for ar in run_detail["agent_runs"] if ar["agent_name"] == "researcher")
    sources = researcher_run["evidence_sources"]
    assert len(sources) > 0, "No research sources found"
    print(f" -> Verified {len(sources)} Evidence Sources:")
    for s in sources:
        print(f"    * [{s['title']}]({s['url']}) - Reliability: {s.get('reliability', 'N/A')}")

    # 9. Review report
    print("\n[Step 9] Verifying Reviewer Audit Results...")
    reviewer_run = next(ar for ar in run_detail["agent_runs"] if ar["agent_name"] == "reviewer")
    audit = reviewer_run["output_data"]
    assert audit["passed"] is True
    score_display = f"{audit['score']}/10" if audit.get("score", 0) > 0 else "Offline Structural Pass"
    print(f" -> Reviewer Audit: {score_display}. Compliance: {audit['compliance_with_objective']}")

    # 10. Save and inspect Artifact
    print("\n[Step 10] Checking Saved Artifacts...")
    arts = client.get(f"/api/v1/artifacts?workspace_id={u1_ws_id}&run_id={run_id}", headers=h1).json()
    assert arts["total"] >= 1
    artifact = arts["items"][0]
    art_id = artifact["id"]
    print(f" -> Artifact Saved: '{artifact['title']}' ({artifact['size_bytes']} bytes, format: {artifact['content_format']})")

    # 11. Download the artifact
    print("\n[Step 11] Downloading Raw Deliverable Attachment...")
    dl_res = client.get(f"/api/v1/artifacts/{art_id}/download", headers=h1)
    assert dl_res.status_code == 200
    assert "attachment" in dl_res.headers.get("content-disposition", "")
    print(f" -> Download verified: Header={dl_res.headers.get('content-disposition')}, Body Length={len(dl_res.text)} chars")

    # 12. View execution history & confirm tenant isolation
    print("\n[Step 12] Validating Execution History & Tenant Boundary Isolation...")
    history_res = client.get(f"/api/v1/tasks?workspace_id={u1_ws_id}", headers=h1).json()
    assert history_res["total"] >= 1
    print(f" -> User 1 Execution History contains {history_res['total']} task(s).")

    # Register User 2 (Adversary)
    reg2 = client.post("/api/v1/auth/register", json={
        "email": u2_email,
        "password": "Password123!",
        "full_name": "Competitor"
    }).json()
    h2 = {"Authorization": f"Bearer {reg2['access_token']}"}

    # Attempt cross-tenant access to User 1's resources
    res_task = client.get(f"/api/v1/tasks/{task_id}", headers=h2)
    assert res_task.status_code == 403, f"Cross-tenant leak on Task: {res_task.status_code}"

    res_run = client.get(f"/api/v1/runs/{run_id}", headers=h2)
    assert res_run.status_code == 403, f"Cross-tenant leak on Run: {res_run.status_code}"

    res_art = client.get(f"/api/v1/artifacts/{art_id}", headers=h2)
    assert res_art.status_code == 403, f"Cross-tenant leak on Artifact: {res_art.status_code}"

    res_dl = client.get(f"/api/v1/artifacts/{art_id}/download", headers=h2)
    assert res_dl.status_code == 403, f"Cross-tenant leak on Download: {res_dl.status_code}"
    print(" -> Cross-tenant security barrier: 403 Forbidden verified across Tasks, Runs, Artifacts, and Downloads!")

    print("\n=================================================================")
    print("ALL 12 END-TO-END WORKFLOW VERIFICATION STEPS PASSED SUCCESSFULLY")
    print("=================================================================")

if __name__ == "__main__":
    run_e2e_audit()
