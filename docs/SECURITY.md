# Security Policy & Architecture

AgentOS enforces security across authentication, authorization, agent sandbox boundaries, and data storage.

## Core Security Controls

### 1. Authentication & Session Management
- **Password Hashing**: Uses modern Argon2id with salt generation via `argon2-cffi`. Passwords are never stored in plaintext or reversible forms.
- **Session Tokens**: JWT tokens signed with HS256 (or RS256 in production) with short TTL (e.g., 60 minutes) for access tokens.
- **Refresh Session Rotation**: Revocable refresh tokens stored with hashes in the database.
- **OAuth 2.0**: Cryptographically verified state parameter to prevent CSRF attacks during external identity linking.

### 2. Multi-Tenant Workspace Scoping
- Every user belongs to one or more Workspaces.
- All domain resources (Tasks, Workflow Runs, Agent Runs, Artifacts, Approvals) enforce `workspace_id` verification before read or write access.
- Cross-tenant data leakage is prevented at both the database query filter and application dependency layers.

### 3. Agent Execution Sandboxing & Controlled Autonomy
- **Zero Arbitrary Execution**: Agents do not have arbitrary shell, filesystem, or OS network access.
- **Read-Only Model Interactions**: Agents produce structured JSON outputs validated against Pydantic schemas.
- **Human-in-the-Loop Gatekeeper**: Irreversible actions (external writes, transactions, emails) halt the workflow in a `waiting_approval` state until an authorized workspace member explicitly reviews and approves or rejects the action.
- **Prompt Injection Defense**: External search results and user inputs are strictly encapsulated in data payloads and sanitized before prompting. Model prompts cannot grant permissions to bypass backend checks.

### 4. Input & Output Validation
- All API endpoints validate request payloads via Pydantic v2 schemas.
- File uploads are validated by mime-type and bounded by size limits (default: 10MB).
- Artifact downloads enforce workspace-level authorization and prevent directory traversal.
