import pytest


def _create_user(client, email, password, full_name):
    res = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "full_name": full_name
    })
    assert res.status_code == 201
    return res.json()


def test_workspace_and_task_lifecycle(client):
    # 1. Create User A
    user_a = _create_user(client, "user_a@agentos.ai", "PasswordA123!", "User Alpha")
    token_a = user_a["access_token"]
    ws_a_id = user_a["default_workspace_id"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # 2. Create User B
    user_b = _create_user(client, "user_b@agentos.ai", "PasswordB123!", "User Beta")
    token_b = user_b["access_token"]
    ws_b_id = user_b["default_workspace_id"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 3. Create Task in Workspace A
    task_payload = {
        "workspace_id": ws_a_id,
        "title": "Analyze AI Education Market in India",
        "objective": "Perform comprehensive competitor analysis, market gap assessment, and recommend an MVP architecture."
    }
    task_res = client.post("/api/v1/tasks", json=task_payload, headers=headers_a)
    assert task_res.status_code == 201
    task = task_res.json()
    task_id = task["id"]
    assert task["status"] == "draft"

    # 4. Enforce Workspace Isolation: User B cannot access Task in Workspace A
    forbidden_res = client.get(f"/api/v1/tasks/{task_id}", headers=headers_b)
    assert forbidden_res.status_code == 403

    # User B cannot list tasks of Workspace A
    forbidden_list = client.get(f"/api/v1/tasks?workspace_id={ws_a_id}", headers=headers_b)
    assert forbidden_list.status_code == 403

    # 5. Execute Task in Workspace A
    exec_res = client.post(f"/api/v1/tasks/{task_id}/execute", headers=headers_a)
    assert exec_res.status_code == 201
    run = exec_res.json()
    run_id = run["id"]
    assert run["status"] == "queued"

    # 6. Verify Task status updated to running
    task_get = client.get(f"/api/v1/tasks/{task_id}", headers=headers_a).json()
    assert task_get["status"] == "running"

    # 7. Advance Run step 1 (queued -> planning -> running)
    adv_res = client.post(f"/api/v1/runs/{run_id}/advance", headers=headers_a)
    assert adv_res.status_code == 200
    adv_data = adv_res.json()
    assert adv_data["status"] == "running"

    # 8. Check Run details & events
    run_detail = client.get(f"/api/v1/runs/{run_id}", headers=headers_a).json()
    assert len(run_detail["agent_runs"]) == 5  # Planner (step 0) + 4 pipeline stages
    assert len(run_detail["events"]) >= 2

    # 9. Cancel Run
    cancel_res = client.post(f"/api/v1/runs/{run_id}/cancel", headers=headers_a)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"
