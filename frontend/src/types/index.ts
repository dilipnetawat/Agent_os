export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  role?: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  workspace_id: string;
  created_by_id?: string;
  title: string;
  objective: string;
  status: "draft" | "running" | "completed" | "failed" | "cancelled";
  created_at: string;
  updated_at: string;
  latest_run_id?: string;
}

export interface WorkflowRun {
  id: string;
  task_id: string;
  status: "queued" | "planning" | "running" | "waiting_provider" | "waiting_approval" | "reviewing" | "completed" | "failed" | "cancelled" | "paused";
  plan_json?: {
    summary?: string;
    missing_information?: string[];
    stages?: Array<{ step: number; agent?: string; agent_name?: string; focus?: string; objective?: string }>;
    constraints?: string[];
    [key: string]: any;
  };
  token_usage_total: number;
  current_step_index: number;
  revision_count: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface AgentRun {
  id: string;
  run_id: string;
  agent_name: string;
  step_index: number;
  status: "pending" | "running" | "completed" | "failed" | "skipped";
  input_data?: Record<string, any>;
  output_data?: Record<string, any>;
  evidence_sources?: Array<{
    title: string;
    url: string;
    snippet: string;
    reliability: string;
  }>;
  tokens_used: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface ExecutionEvent {
  id: string;
  run_id: string;
  event_type: "state_change" | "agent_start" | "agent_complete" | "finding" | "evidence" | "approval_needed" | "error";
  agent_name?: string;
  message: string;
  payload?: Record<string, any>;
  created_at: string;
}

export interface Approval {
  id: string;
  run_id: string;
  action_type: string;
  description: string;
  parameters?: Record<string, any>;
  status: "pending" | "approved" | "rejected";
  decided_by_id?: string;
  decision_reason?: string;
  created_at: string;
  decided_at?: string;
}

export interface Artifact {
  id: string;
  workspace_id: string;
  run_id: string;
  title: string;
  artifact_type: "report" | "code" | "analysis" | "schema";
  content_format: string;
  content_text?: string;
  size_bytes: number;
  created_at: string;
}

export interface AgentMetadata {
  id: string;
  name: string;
  title: string;
  role_description: string;
  capabilities: string[];
  icon: string;
  system_prompt_summary?: string;
}

export interface UsageSummary {
  workspace_id: string;
  plan_slug: string;
  metrics: Array<{
    metric: string;
    used: number;
    limit: number;
    unit: string;
  }>;
}

export interface Limits {
  plan_slug: string;
  max_tasks_per_month: number;
  token_budget_monthly: number;
  max_concurrent_runs: number;
  used_tasks_this_month: number;
  used_tokens_this_month: number;
}

export interface ChatMessageResponse {
  reply: string;
  suggested_questions: string[];
  intent: string;
  action_url?: string;
  action_label?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  suggested_questions?: string[];
  action_url?: string;
  action_label?: string;
}
