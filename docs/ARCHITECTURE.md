# System Architecture

AgentOS is built as a clean, modular monolith designed for horizontal SaaS evolution.

## Architectural Layers

1. **Presentation Layer (Frontend)**:
   - Vite + React + TypeScript + Tailwind CSS.
   - Clean component hierarchy (`ui/`, `layout/`, `navigation/`, `feedback/`).
   - Feature-first structure (`features/tasks`, `features/agents`, `features/execution`, etc.).
   - Persistent theme management and typed REST API client with interceptors for auth tokens.

2. **API & Routing Layer (Backend)**:
   - FastAPI with versioned routing under `/api/v1`.
   - Structured Pydantic v2 schemas for all inputs and outputs.
   - Centralized exception handlers translating domain errors to standard RFC 7807 problem details.
   - Middleware for request tracing, CORS, security headers, and rate limiting.

3. **Core & Security Layer**:
   - Argon2id password hashing for robust password security.
   - Cryptographically signed JWT tokens (short-lived access tokens, revocable refresh sessions).
   - Multi-tenant workspace isolation enforcing role-based access control (RBAC).

4. **Domain & Data Access Layer**:
   - SQLAlchemy 2.0 declarative mapping with mapped columns and type annotations.
   - Alembic database migration management.
   - Repository/Service pattern decoupling business logic from storage mechanics.
   - Dual-engine compatibility: SQLite for zero-setup local dev and PostgreSQL for production concurrency.

5. **AI Orchestration & Agent Layer**:
   - Provider abstraction (`integrations/ai/base.py`) supporting Google Gemini via the official SDK.
   - 6 specialized agents (`Planner`, `Researcher`, `Analyst`, `Developer`, `Writer`, `Reviewer`).
   - Persistent finite state machine tracking execution stages and handoffs.
   - Request-driven resumable execution with REST polling and strict token/invocation budgets.

6. **Storage Layer**:
   - Pluggable storage provider abstraction (Local file system with path validation, ready for S3-compatible object storage).
