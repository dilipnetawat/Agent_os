import {
  Approval,
  Artifact,
  AgentMetadata,
  Limits,
  Task,
  UsageSummary,
  User,
  WorkflowRun,
  AgentRun,
  ExecutionEvent,
  Workspace,
} from "../types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = sessionStorage.getItem("agentos_access_token");
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      sessionStorage.setItem("agentos_access_token", token);
    } else {
      sessionStorage.removeItem("agentos_access_token");
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;
    const headers = new Headers(options.headers || {});

    if (this.token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${this.token}`);
    }

    if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error?.message || errorData.detail || errorMessage;
      } catch {
        // Fallback to default message
      }
      throw new Error(errorMessage);
    }

    // Check if 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // Auth
  async register(data: { email: string; password: string; full_name: string; workspace_name?: string }) {
    const res = await this.request<{
      access_token: string;
      user_id: string;
      email: string;
      full_name: string;
      default_workspace_id: string;
    }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setToken(res.access_token);
    return res;
  }

  async login(data: { email: string; password: string }) {
    const res = await this.request<{
      access_token: string;
      user_id: string;
      email: string;
      full_name: string;
      default_workspace_id: string;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setToken(res.access_token);
    return res;
  }

  async logout() {
    try {
      await this.request("/auth/logout", { method: "POST" });
    } finally {
      this.setToken(null);
    }
  }

  async getMe() {
    return this.request<{ user: User; default_workspace_id: string; role: string }>("/auth/me");
  }

  // Workspaces
  async listWorkspaces() {
    return this.request<Workspace[]>("/workspaces");
  }

  async createWorkspace(name: string) {
    return this.request<Workspace>("/workspaces", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  // Tasks
  async listTasks(workspaceId: string, status?: string) {
    const query = new URLSearchParams({ workspace_id: workspaceId });
    if (status) query.append("status", status);
    return this.request<{ items: Task[]; total: number }>(`/tasks?${query.toString()}`);
  }

  async getTask(taskId: string) {
    return this.request<Task>(`/tasks/${taskId}`);
  }

  async createTask(data: { workspace_id: string; title: string; objective: string }) {
    return this.request<Task>("/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async executeTask(taskId: string) {
    return this.request<WorkflowRun>(`/tasks/${taskId}/execute`, {
      method: "POST",
    });
  }

  // Runs & Execution
  async getRun(runId: string) {
    return this.request<{
      run: WorkflowRun;
      agent_runs: AgentRun[];
      events: ExecutionEvent[];
      pending_approval_id?: string;
    }>(`/runs/${runId}`);
  }

  async advanceRun(runId: string) {
    return this.request<{
      run_id: string;
      status: string;
      current_step_index: number;
      completed: boolean;
      requires_approval: boolean;
      message: string;
    }>(`/runs/${runId}/advance`, {
      method: "POST",
    });
  }

  async cancelRun(runId: string) {
    return this.request<WorkflowRun>(`/runs/${runId}/cancel`, {
      method: "POST",
    });
  }

  async retryRun(runId: string) {
    return this.request<WorkflowRun>(`/runs/${runId}/retry`, {
      method: "POST",
    });
  }

  async getRunEvents(runId: string) {
    return this.request<ExecutionEvent[]>(`/runs/${runId}/events`);
  }

  // Agents
  async listAgents() {
    return this.request<AgentMetadata[]>("/agents");
  }

  async getAgent(agentId: string) {
    return this.request<AgentMetadata & { system_prompt_summary: string }>(`/agents/${agentId}`);
  }

  // Approvals
  async listApprovals(workspaceId: string, status?: string) {
    const query = new URLSearchParams({ workspace_id: workspaceId });
    if (status) query.append("status", status);
    return this.request<Approval[]>(`/approvals?${query.toString()}`);
  }

  async submitApprovalDecision(approvalId: string, decision: "approved" | "rejected", reason?: string) {
    return this.request<Approval>(`/approvals/${approvalId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, reason }),
    });
  }

  // Artifacts
  async listArtifacts(workspaceId: string, runId?: string) {
    const query = new URLSearchParams({ workspace_id: workspaceId });
    if (runId) query.append("run_id", runId);
    return this.request<{ items: Artifact[]; total: number }>(`/artifacts?${query.toString()}`);
  }

  async getArtifact(artifactId: string) {
    return this.request<Artifact>(`/artifacts/${artifactId}`);
  }

  getArtifactDownloadUrl(artifactId: string): string {
    const token = this.getToken();
    const url = `${BASE_URL}/artifacts/${artifactId}/download`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  }

  // Usage & Limits
  async getUsage(workspaceId: string) {
    return this.request<UsageSummary>(`/usage?workspace_id=${workspaceId}`);
  }

  async getLimits(workspaceId: string) {
    return this.request<Limits>(`/usage/limits?workspace_id=${workspaceId}`);
  }

  // Help Chat Assistant
  async chatWithAssistant(message: string, history?: Array<{ role: string; content: string }>) {
    return this.request<{
      reply: string;
      suggested_questions: string[];
      intent: string;
      action_url?: string;
      action_label?: string;
    }>("/chat", {
      method: "POST",
      body: JSON.stringify({ message, history }),
    });
  }
}

export const api = new ApiClient();
