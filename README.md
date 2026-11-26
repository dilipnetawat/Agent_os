# AgentOS — Universal AI Workforce Operating System

AgentOS is an orchestration platform and operating system for autonomous, multi-agent AI workforces. Designed for scalable SaaS delivery and the Embarko Student Challenge 2026, AgentOS coordinates specialized autonomous agents (Planner, Researcher, Analyst, Developer, Writer, Reviewer) through a persistent state machine, strict workspace isolation, and evidence-grounded validation.

---

## Architecture Overview

```text
               +----------------------------------------------------+
               |                Vite + React Frontend               |
               | (Dark SaaS UI, Task Console, Execution Monitor)    |
               +-------------------------+--------------------------+
                                         | REST / Session Auth
                                         v
               +----------------------------------------------------+
               |                 FastAPI Backend                    |
               |                                                    |
               |  +---------------------+  +---------------------+  |
               |  | Auth & Workspaces   |  | State Machine & Run |  |
               |  | (Argon2id, RBAC)    |  | (Resumable, Queued) |  |
               |  +---------------------+  +---------------------+  |
               |                                                    |
               |  +-----------------------------------------------+ |
               |  |             Agent Orchestration Engine        | |
               |  |  Planner -> Researcher -> Analyst ->          | |
               |  |  Developer -> Writer -> Reviewer              | |
               |  +-----------------------------------------------+ |
               +-------------------------+--------------------------+
                                         |
                       +-----------------+-----------------+
                       v                                   v
        +-----------------------------+     +-----------------------------+
        |   PostgreSQL / SQLite DB    |     |  Google Gemini AI Provider  |
        |  (SQLAlchemy 2.0 + Alembic) |     |  (Structured Output Models) |
        +-----------------------------+     +-----------------------------+
```

---

## Key Differentiators

- **Deterministic Agent Coordination**: Transparent handoffs with structured inputs/outputs rather than uncontrolled conversation loops.
- **Controlled Autonomy**: Explicit user approval checkpoints for sensitive or irreversible actions.
- **Evidence-Grounded Research**: Citations, source provenance tracking, and factual consistency checks.
- **Multi-Tenant Workspace Isolation**: Strict role-based tenant scoping across tasks, runs, artifacts, and usage.
- **Resumable State Machine**: Request-driven execution with polling, budget enforcement, and zero silent failures.

---

## Project Structure

```text
AgentOS/
├── backend/            # FastAPI, SQLAlchemy 2, Alembic, Gemini AI agents
│   ├── app/
│   │   ├── api/v1/     # REST API endpoints
│   │   ├── agents/     # 6 Specialized agents & registry
│   │   ├── core/       # Security, config, permissions, rate limiting
│   │   ├── db/         # Engine, session, base models
│   │   ├── models/     # Declarative SQLAlchemy models
│   │   ├── schemas/    # Pydantic v2 schemas
│   │   └── orchestration/ # Execution engine, state machine, policies
│   ├── migrations/     # Alembic database migrations
│   └── tests/          # Unit, integration, and API test suites
├── frontend/           # Vite, React, TypeScript, Tailwind CSS
│   ├── public/         # Static assets, robots.txt, sitemap.xml
│   └── src/            # Features, components, router, services
├── docs/               # System documentation and operational guides
├── README.md
└── LICENSE
```

---

## Quickstart

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Visit `http://localhost:5173` to access the application.
