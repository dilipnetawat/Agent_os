import pytest


def test_register_and_login_flow(client):
    # 1. Register
    reg_payload = {
        "email": "alex.founder@agentos.ai",
        "password": "StrongPassword2026!",
        "full_name": "Alex Founder",
        "workspace_name": "Acme Ventures"
    }
    reg_res = client.post("/api/v1/auth/register", json=reg_payload)
    assert reg_res.status_code == 201
    data = reg_res.json()
    assert "access_token" in data
    assert data["email"] == "alex.founder@agentos.ai"
    assert data["default_workspace_id"] != ""
    workspace_id = data["default_workspace_id"]

    # 2. Reject duplicate email
    dup_res = client.post("/api/v1/auth/register", json=reg_payload)
    assert dup_res.status_code == 409

    # 3. Login
    login_payload = {
        "email": "alex.founder@agentos.ai",
        "password": "StrongPassword2026!"
    }
    login_res = client.post("/api/v1/auth/login", json=login_payload)
    assert login_res.status_code == 200
    token_data = login_res.json()
    token = token_data["access_token"]
    assert token_data["default_workspace_id"] == workspace_id

    # 4. Access /auth/me with Bearer token
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["user"]["email"] == "alex.founder@agentos.ai"
    assert me_data["default_workspace_id"] == workspace_id

    # 5. Unauthorized access without token
    bad_res = client.get("/api/v1/auth/me")
    assert bad_res.status_code == 401


def test_health_check_endpoint(client):
    """Verify production health check endpoint with database probe."""
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"
    assert "version" in data
