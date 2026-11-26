import pytest
from app.models.task import Task
from app.models.workflow import WorkflowRun, AgentRun, ExecutionEvent
from app.models.artifact import Artifact
from app.models.approval import Approval
from app.orchestration.engine import OrchestrationEngine


def test_full_agent_workflow_execution(client, db):
    # 1. Register user & get workspace
    reg_res = client.post("/api/v1/auth/register", json={
        "email": "sarah.lead@agentos.ai",
        "password": "Password123!",
        "full_name": "Sarah Lead"
    })
    assert reg_res.status_code == 201
    auth_data = reg_res.json()
    token = auth_data["access_token"]
    ws_id = auth_data["default_workspace_id"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create Task: Indian EdTech Showcase Objective
    task_res = client.post("/api/v1/tasks", json={
        "workspace_id": ws_id,
        "title": "Indian AI EdTech Startup Opportunity",
        "objective": "Research the AI education market in India and prepare a startup opportunity report with competitors, market gaps, target customers, risks, and an MVP recommendation."
    }, headers=headers)
    assert task_res.status_code == 201
    task_id = task_res.json()["id"]

    # 3. Trigger execution
    exec_res = client.post(f"/api/v1/tasks/{task_id}/execute", headers=headers)
    assert exec_res.status_code == 201
    run_id = exec_res.json()["id"]

    # 4. Advance Step 1: Queued -> Planning -> Running
    adv1 = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers).json()
    assert adv1["status"] == "running"
    assert adv1["completed"] is False

    # Check that Planner created pipeline stages
    run_detail = client.get(f"/api/v1/runs/{run_id}", headers=headers).json()
    assert len(run_detail["agent_runs"]) >= 4  # planner + pipeline stages

    # 5. Advance through each pipeline stage until completion
    # Pipeline stages: Researcher, Analyst, Developer, Writer, Reviewer
    max_advances = 10
    completed = False
    for i in range(max_advances):
        adv_res = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers).json()
        if adv_res["completed"]:
            completed = True
            break

    assert completed is True, "Workflow should successfully complete after advancing through all agent stages"

    # 6. Verify final database state
    final_run = client.get(f"/api/v1/runs/{run_id}", headers=headers).json()
    assert final_run["run"]["status"] == "completed"
    assert final_run["run"]["token_usage_total"] > 0

    # 7. Verify Artifact was generated
    art_res = client.get(f"/api/v1/artifacts?workspace_id={ws_id}&run_id={run_id}", headers=headers).json()
    assert art_res["total"] >= 1
    artifact = art_res["items"][0]
    assert "report" in artifact["artifact_type"]
    assert len(artifact["content_text"]) > 100
    assert "Executive Summary" in artifact["content_text"]
    assert "http" in artifact["content_text"]  # Verified source links present


def test_controlled_autonomy_approval_gate(client, db):
    # Register user
    reg = client.post("/api/v1/auth/register", json={
        "email": "gatekeeper@agentos.ai",
        "password": "Password123!",
        "full_name": "Gatekeeper"
    }).json()
    token = reg["access_token"]
    ws_id = reg["default_workspace_id"]
    headers = {"Authorization": f"Bearer {token}"}

    # Objective containing a sensitive action: dispatching email or publishing content
    task_res = client.post("/api/v1/tasks", json={
        "workspace_id": ws_id,
        "title": "Email External Prospects",
        "objective": "Research potential partners and send email invitations to all founders."
    }, headers=headers).json()

    exec_res = client.post(f"/api/v1/tasks/{task_res['id']}/execute", headers=headers).json()
    run_id = exec_res["id"]

    # Advance: Policy should catch 'send email' and pause in waiting_approval
    adv = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers).json()
    assert adv["requires_approval"] is True
    assert adv["status"] == "waiting_approval"

    # Verify approval record exists
    approvals = client.get(f"/api/v1/approvals?workspace_id={ws_id}", headers=headers).json()
    assert len(approvals) >= 1
    approval_id = approvals[0]["id"]
    assert approvals[0]["status"] == "pending"

    # Authorize decision
    dec_res = client.post(f"/api/v1/approvals/{approval_id}/decision", json={
        "decision": "approved",
        "reason": "Authorized by workspace owner for test"
    }, headers=headers)
    assert dec_res.status_code == 200
    assert dec_res.json()["status"] == "approved"

    # Run can now resume
    adv_resumed = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers).json()
    assert adv_resumed["status"] in ["planning", "running", "reviewing", "completed"]
