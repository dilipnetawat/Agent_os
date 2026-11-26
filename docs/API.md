# AgentOS API Specification

All endpoints are prefixed with `/api/v1`.

## Authentication
- `POST /auth/register` — Register a new user account and default personal workspace.
- `POST /auth/login` — Authenticate credentials; returns access token and sets refresh session.
- `POST /auth/refresh` — Rotate refresh session and issue new access token.
- `POST /auth/logout` — Revoke active session.
- `GET /auth/google` — Initialize Google OAuth 2.0 flow with CSRF state token.
- `GET /auth/google/callback` — Handle Google OAuth 2.0 callback.
- `GET /auth/me` — Return current authenticated user profile and default workspace.

## Workspaces
- `GET /workspaces` — List workspaces accessible to current user.
- `POST /workspaces` — Create a new workspace.
- `GET /workspaces/{id}` — Fetch details and member roles for a workspace.
- `PATCH /workspaces/{id}` — Update workspace settings.

## Tasks
- `POST /tasks` — Create a new task objective.
- `GET /tasks` — List tasks for current workspace (with pagination and status filtering).
- `GET /tasks/{id}` — Retrieve task details and execution runs.
- `PATCH /tasks/{id}` — Update task title or objective.
- `POST /tasks/{id}/execute` — Trigger execution workflow for the task.

## Execution Runs
- `GET /runs/{id}` — Get status, current step, and plan for a workflow run.
- `POST /runs/{id}/advance` — Advance the state machine by executing the next pending agent step.
- `POST /runs/{id}/cancel` — Cancel an in-progress workflow run.
- `POST /runs/{id}/retry` — Retry a failed agent step within retry budget limits.
- `GET /runs/{id}/events` — Stream or poll execution events, logs, and agent handoffs.

## Agents
- `GET /agents` — Directory of available workforce agents and their capabilities.
- `GET /agents/{id}` — Detailed specifications, input/output schemas, and system prompt profile.

## Approvals
- `GET /approvals` — List pending and historic approvals for the workspace.
- `POST /approvals/{id}/decision` — Approve or reject a requested agent action.

## Artifacts
- `GET /artifacts` — List deliverables and generated artifacts for a run or workspace.
- `GET /artifacts/{id}` — Retrieve artifact metadata and inline content.
- `GET /artifacts/{id}/download` — Stream or download raw artifact file.

## Usage
- `GET /usage` — Aggregated workspace token and invocation usage metrics.
- `GET /usage/limits` — Quota limits and remaining budget for current billing cycle.
