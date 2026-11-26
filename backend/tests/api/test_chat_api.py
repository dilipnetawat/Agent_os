import pytest


def test_chat_assistant_greetings(client):
    res = client.post("/api/v1/chat", json={"message": "Hello"})
    assert res.status_code == 200
    data = res.json()
    assert "AgentOS Assistant" in data["reply"]
    assert data["intent"] == "greeting"
    assert len(data["suggested_questions"]) > 0


def test_chat_assistant_how_are_you(client):
    res = client.post("/api/v1/chat", json={"message": "How are you?"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "conversational"
    assert "doing well" in data["reply"].lower()


def test_chat_assistant_who_are_you(client):
    res = client.post("/api/v1/chat", json={"message": "Who are you?"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "who_are_you"
    assert "agentos help assistant" in data["reply"].lower()


def test_chat_assistant_explain_in_simple_words(client):
    res = client.post("/api/v1/chat", json={"message": "Explain in simple words"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "explain_simple"
    assert "simple words" in data["reply"].lower()


def test_chat_assistant_how_do_i_start(client):
    res = client.post("/api/v1/chat", json={"message": "How do I start?"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "create_task_help"
    assert data["action_url"] == "/tasks/new"


def test_chat_assistant_build_application_guidance(client):
    res = client.post("/api/v1/chat", json={"message": "Can you help me build a website?"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "build_software_help"
    assert "architecture" in data["reply"].lower()


def test_chat_assistant_joke_honest_limitation(client):
    res = client.post("/api/v1/chat", json={"message": "Tell me a joke"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "entertainment_unsupported"
    assert "offline" in data["reply"].lower()


def test_chat_assistant_concept_questions(client):
    res_ai = client.post("/api/v1/chat", json={"message": "What is AI?"})
    assert res_ai.status_code == 200
    assert res_ai.json()["intent"] == "concept_ai"

    res_py = client.post("/api/v1/chat", json={"message": "What is Python?"})
    assert res_py.status_code == 200
    assert res_py.json()["intent"] == "concept_python"

    res_api = client.post("/api/v1/chat", json={"message": "Explain API"})
    assert res_api.status_code == 200
    assert res_api.json()["intent"] == "concept_api"


def test_chat_assistant_what_is_agentos(client):
    res = client.post("/api/v1/chat", json={"message": "What is AgentOS?"})
    assert res.status_code == 200
    data = res.json()
    assert "Workforce" in data["reply"]
    assert data["intent"] == "about_agentos"


def test_chat_assistant_capabilities(client):
    res = client.post("/api/v1/chat", json={"message": "What can you do?"})
    assert res.status_code == 200
    data = res.json()
    assert "strategic" in data["reply"].lower()
    assert data["intent"] == "capabilities"


def test_chat_assistant_how_workflow_works(client):
    res = client.post("/api/v1/chat", json={"message": "How does the workflow work?"})
    assert res.status_code == 200
    data = res.json()
    assert "Chief Planner" in data["reply"]
    assert data["intent"] == "how_it_works"


def test_chat_assistant_find_results_and_artifacts(client):
    res = client.post("/api/v1/chat", json={"message": "Where are my results?"})
    assert res.status_code == 200
    data = res.json()
    assert "Deliverables" in data["reply"]
    assert data["action_url"] == "/artifacts"


def test_chat_assistant_create_task_help(client):
    res = client.post("/api/v1/chat", json={"message": "How do I create a task?"})
    assert res.status_code == 200
    data = res.json()
    assert "New Objective" in data["reply"]
    assert data["action_url"] == "/tasks/new"


def test_chat_assistant_agent_roles(client):
    res1 = client.post("/api/v1/chat", json={"message": "What does the Researcher agent do?"})
    assert res1.status_code == 200
    assert "evidence" in res1.json()["reply"].lower()

    res2 = client.post("/api/v1/chat", json={"message": "What does the Reviewer do?"})
    assert res2.status_code == 200
    assert "auditor" in res2.json()["reply"].lower()


def test_chat_assistant_controlled_autonomy(client):
    res = client.post("/api/v1/chat", json={"message": "What is controlled autonomy and approvals?"})
    assert res.status_code == 200
    assert "human-in-the-loop" in res.json()["reply"].lower()
    assert res.json()["action_url"] == "/approvals"


def test_chat_assistant_gemini_and_ai_unavailable(client):
    res1 = client.post("/api/v1/chat", json={"message": "Why is AI unavailable?"})
    assert res1.status_code == 200
    assert "GEMINI_API_KEY" in res1.json()["reply"]

    res2 = client.post("/api/v1/chat", json={"message": "How do I connect my API key?"})
    assert res2.status_code == 200
    assert "Google AI Studio" in res2.json()["reply"]


def test_chat_assistant_redirects_workforce_objective(client):
    res = client.post("/api/v1/chat", json={"message": "Research AI healthcare startups in Europe"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "redirect_to_workforce"
    assert "6-agent autonomous workforce" in data["reply"]
    assert "/tasks/new" in data["action_url"]


def test_chat_assistant_unsupported_offline_honest_fallback(client):
    # Arbitrary question when GEMINI_API_KEY is missing
    res = client.post("/api/v1/chat", json={"message": "Who won the 1994 World Cup final?"})
    assert res.status_code == 200
    data = res.json()
    assert "offline mode" in data["reply"].lower()
    assert "gemini_api_key" in data["reply"].lower()


def test_disallow_greetings_as_workforce_task(client):
    # Register user & workspace
    reg = client.post("/api/v1/auth/register", json={
        "email": "chat_tester@agentos.ai",
        "password": "Password123!",
        "full_name": "Chat Tester"
    }).json()
    token = reg["access_token"]
    ws_id = reg["default_workspace_id"]
    headers = {"Authorization": f"Bearer {token}"}

    # Greeting should be rejected as a workforce task
    bad_task = client.post("/api/v1/tasks", json={
        "workspace_id": ws_id,
        "title": "Hello",
        "objective": "Hello there how are you doing today"
    }, headers=headers)
    assert bad_task.status_code == 422
    data = bad_task.json()
    err_msg = data.get("error", {}).get("message", "") or data.get("detail", "")
    assert "conversational message" in err_msg


def test_chat_assistant_multiword_objectives_regression(client):
    import urllib.parse

    regression_objectives = [
        "Create a SaaS business proposal",
        "Create a student productivity app project plan",
        "Create an executive business proposal for a new SaaS product",
        "Create a technical project plan for a student productivity app",
        "Create a technical architecture blueprint for an enterprise CRM",
        "Create a PRD for an AI agent platform",
        "Prepare an executive strategy roadmap for Series A expansion",
        "Draft a software architecture specification",
        "Write a research report on renewable energy adoption",
        "Research EV adoption in India",
        "Analyze cybersecurity risks in AI agents",
    ]

    for obj in regression_objectives:
        res = client.post("/api/v1/chat", json={"message": obj})
        assert res.status_code == 200, f"Failed for '{obj}': {res.text}"
        data = res.json()
        assert data["intent"] == "redirect_to_workforce", f"Expected redirect_to_workforce for '{obj}', got {data['intent']}"
        assert data["action_label"] == "Deploy This Objective"
        assert "/tasks/new?prefill=" in data["action_url"]

        # Verify exact objective preservation in the action URL
        parsed = urllib.parse.urlparse(data["action_url"])
        qs = urllib.parse.parse_qs(parsed.query)
        assert qs.get("prefill", [""])[0] == obj, f"Prefill did not preserve '{obj}' exactly: got {qs.get('prefill')}"


def test_chat_assistant_ordinary_conversational_inputs_not_redirected(client):
    conversational_inputs = [
        ("How do I create a task?", "create_task_help"),
        ("How to create a task", "create_task_help"),
        ("What is a project plan?", "unsupported_offline_fallback"),
        ("What is AgentOS?", "about_agentos"),
        ("Tell me a joke", "entertainment_unsupported"),
        ("Hello!", "greeting"),
        ("How are you?", "conversational"),
        ("Can you explain how to create a roadmap?", "unsupported_offline_fallback"),
        ("asdkfjhasdfkjhasdf", "unsupported_offline_fallback"),
    ]

    for inp, expected_intent in conversational_inputs:
        res = client.post("/api/v1/chat", json={"message": inp})
        assert res.status_code == 200
        data = res.json()
        assert data["intent"] != "redirect_to_workforce", f"'{inp}' should NOT be redirected to workforce"
        assert data["intent"] == expected_intent, f"'{inp}' expected intent {expected_intent}, got {data['intent']}"

