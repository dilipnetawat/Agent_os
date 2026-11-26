# Database Architecture & Entity Specifications

AgentOS uses SQLAlchemy 2.0 with strict foreign key constraints, indexing on lookup fields, and workspace-scoped ownership.

## Entity Relationship Overview

```text
User 1 -- * WorkspaceMembership * -- 1 Workspace
User 1 -- * Session
User 1 -- * OAuthAccount

Workspace 1 -- * Task 1 -- * WorkflowRun
WorkflowRun 1 -- * AgentRun
WorkflowRun 1 -- * ExecutionEvent
WorkflowRun 1 -- * Approval
WorkflowRun 1 -- * Artifact
Workspace 1 -- * UsageRecord
```

## Tables & Models

1. **`users`**
   - `id`: UUID (Primary Key)
   - `email`: String (Unique, Indexed)
   - `hashed_password`: String (Argon2id)
   - `full_name`: String
   - `is_active`: Boolean (Default True)
   - `is_verified`: Boolean (Default False)
   - `created_at`, `updated_at`: DateTime (UTC)

2. **`workspaces`**
   - `id`: UUID (Primary Key)
   - `name`: String
   - `slug`: String (Unique)
   - `owner_id`: UUID (FK -> `users.id`)
   - `created_at`, `updated_at`: DateTime (UTC)

3. **`workspace_memberships`**
   - `id`: UUID (Primary Key)
   - `workspace_id`: UUID (FK -> `workspaces.id`)
   - `user_id`: UUID (FK -> `users.id`)
   - `role`: String (Enum: `owner`, `admin`, `member`, `viewer`)
   - UniqueConstraint(`workspace_id`, `user_id`)

4. **`oauth_accounts`**
   - `id`: UUID (Primary Key)
   - `user_id`: UUID (FK -> `users.id`)
   - `provider`: String (`google`)
   - `provider_user_id`: String
   - `created_at`: DateTime (UTC)

5. **`sessions`**
   - `id`: UUID (Primary Key)
   - `user_id`: UUID (FK -> `users.id`)
   - `refresh_token_hash`: String (Indexed)
   - `expires_at`: DateTime (UTC)
   - `is_revoked`: Boolean (Default False)
   - `created_at`: DateTime (UTC)

6. **`tasks`**
   - `id`: UUID (Primary Key)
   - `workspace_id`: UUID (FK -> `workspaces.id`, Indexed)
   - `created_by_id`: UUID (FK -> `users.id`)
   - `title`: String
   - `objective`: Text
   - `status`: String (Enum: `draft`, `running`, `completed`, `failed`, `cancelled`)
   - `created_at`, `updated_at`: DateTime (UTC)

7. **`workflow_runs`**
   - `id`: UUID (Primary Key)
   - `task_id`: UUID (FK -> `tasks.id`, Indexed)
   - `status`: String (`queued`, `planning`, `running`, `waiting_approval`, `reviewing`, `completed`, `failed`, `cancelled`)
   - `plan_json`: JSON
   - `token_usage_total`: Integer (Default 0)
   - `current_step_index`: Integer (Default 0)
   - `started_at`, `completed_at`: DateTime (UTC, Nullable)

8. **`agent_runs`**
   - `id`: UUID (Primary Key)
   - `run_id`: UUID (FK -> `workflow_runs.id`, Indexed)
   - `agent_name`: String (e.g., `planner`, `researcher`, `analyst`, `developer`, `writer`, `reviewer`)
   - `status`: String (`pending`, `running`, `completed`, `failed`, `skipped`)
   - `input_data`: JSON
   - `output_data`: JSON
   - `evidence_sources`: JSON
   - `tokens_used`: Integer (Default 0)
   - `error_message`: Text (Nullable)
   - `started_at`, `completed_at`: DateTime (UTC, Nullable)

9. **`execution_events`**
   - `id`: UUID (Primary Key)
   - `run_id`: UUID (FK -> `workflow_runs.id`, Indexed)
   - `event_type`: String (`state_change`, `agent_start`, `agent_complete`, `finding`, `evidence`, `approval_needed`, `error`)
   - `message`: Text
   - `payload`: JSON
   - `created_at`: DateTime (UTC)

10. **`approvals`**
    - `id`: UUID (Primary Key)
    - `run_id`: UUID (FK -> `workflow_runs.id`, Indexed)
    - `action_type`: String (`external_write`, `publish`, `transaction`, etc.)
    - `description`: Text
    - `status`: String (`pending`, `approved`, `rejected`)
    - `decided_by_id`: UUID (FK -> `users.id`, Nullable)
    - `decision_reason`: Text (Nullable)
    - `created_at`, `decided_at`: DateTime (UTC)

11. **`artifacts`**
    - `id`: UUID (Primary Key)
    - `workspace_id`: UUID (FK -> `workspaces.id`, Indexed)
    - `run_id`: UUID (FK -> `workflow_runs.id`, Indexed)
    - `title`: String
    - `artifact_type`: String (`report`, `code`, `analysis`, `schema`)
    - `content_format`: String (`markdown`, `json`, `text`)
    - `file_path`: String (Local or S3 URI)
    - `created_at`: DateTime (UTC)

12. **`usage_records`**
    - `id`: UUID (Primary Key)
    - `workspace_id`: UUID (FK -> `workspaces.id`, Indexed)
    - `metric`: String (`tokens`, `agent_invocations`, `search_queries`)
    - `quantity`: Integer
    - `recorded_at`: DateTime (UTC)

13. **`plans` & `entitlements`**
    - Configured tier quotas (Free, Starter, Pro) governing concurrent runs, token caps, and search limits.
