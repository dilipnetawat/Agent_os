import React, { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Sparkles,
  Play,
  RotateCcw,
  XCircle,
  Clock,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  FileCode,
  Check,
  Copy,
  Download,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  Maximize2,
  Cpu,
  Terminal,
  Layers,
  ChevronDown,
  Info,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { Dialog } from "../../components/ui/Dialog";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { MarkdownViewer } from "../../components/ui/MarkdownViewer";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";
import { Task, WorkflowRun, AgentRun, ExecutionEvent, Artifact, Approval } from "../../types";
import { formatDate } from "../../lib/utils";

const AGENT_ORDER = ["planner", "researcher", "analyst", "developer", "writer", "reviewer"] as const;

const AGENT_META: Record<string, { role: string; icon: any; focus: string }> = {
  planner: { role: "Milestone Planner", icon: Compass, focus: "Decomposes objective into sequential milestones" },
  researcher: { role: "Intelligence Scout", icon: Search, focus: "Gathers verified web evidence & citations" },
  analyst: { role: "Strategic Analyst", icon: BarChart3, focus: "Evaluates competitors, market gaps, & moats" },
  developer: { role: "Systems Engineer", icon: Code2, focus: "Architects software schemas & technical logic" },
  writer: { role: "Executive Author", icon: FileText, focus: "Synthesizes findings into final report" },
  reviewer: { role: "Quality Auditor", icon: CheckCircle2, focus: "Audits deliverable structure & compliance" },
};

export function TaskWorkspacePage() {
  const { taskId } = useParams<{ taskId: string }>();
  const { addToast } = useToast();

  const [task, setTask] = useState<Task | null>(null);
  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [agentRuns, setAgentRuns] = useState<AgentRun[]>([]);
  const [events, setEvents] = useState<ExecutionEvent[]>([]);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [pendingApproval, setPendingApproval] = useState<Approval | null>(null);

  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [starting, setStarting] = useState(false);

  // Selected artifact
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null);
  const [deliverableContent, setDeliverableContent] = useState<string | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);
  const [copiedDeliverable, setCopiedDeliverable] = useState(false);

  // Fullscreen modal
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Polling ref
  const pollIntervalRef = useRef<any>(null);

  const fetchState = async (showLoading = false) => {
    if (!taskId) return;
    if (showLoading) setLoading(true);
    try {
      const taskData = await api.getTask(taskId);
      setTask(taskData);

      if (taskData.latest_run_id) {
        const runData = await api.getRun(taskData.latest_run_id);
        setRun(runData.run);
        setAgentRuns(runData.agent_runs || []);
        setEvents(runData.events || []);

        // Fetch artifacts
        const artData = await api.listArtifacts(taskData.workspace_id, taskData.latest_run_id);
        const artList = artData.items || [];
        setArtifacts(artList);

        if (artList.length > 0 && !selectedArtifactId) {
          setSelectedArtifactId(artList[0].id);
        }

        // Check for pending approval
        if (runData.run.status === "waiting_approval") {
          const appList = await api.listApprovals(taskData.workspace_id, "pending");
          const matching = appList.find((a) => a.run_id === taskData.latest_run_id);
          setPendingApproval(matching || null);
        } else {
          setPendingApproval(null);
        }
      }
    } catch (err) {
      console.error("Error fetching workspace data:", err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchState(true);

    // Active polling every 3 seconds while task is running
    pollIntervalRef.current = setInterval(() => {
      fetchState(false);
    }, 3000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [taskId]);

  // Load deliverable text whenever selectedArtifactId changes
  useEffect(() => {
    if (!selectedArtifactId) return;
    let isMounted = true;
    setLoadingContent(true);
    api
      .getArtifact(selectedArtifactId)
      .then((art) => {
        if (isMounted) setDeliverableContent(art.content_text || "");
      })
      .catch((err) => {
        console.error("Failed to load artifact content:", err);
      })
      .finally(() => {
        if (isMounted) setLoadingContent(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedArtifactId]);

  const handleStartWorkforce = async () => {
    if (!task) return;
    setStarting(true);
    try {
      await api.executeTask(task.id);
      addToast({
        title: "Workforce Dispatched",
        description: "Milestone planning initiated.",
        type: "success",
      });
      await fetchState(false);
    } catch (err: any) {
      addToast({
        title: "Activation Failed",
        description: err.message || "Failed to start workforce execution",
        type: "error",
      });
    } finally {
      setStarting(false);
    }
  };

  const handleAdvance = async () => {
    if (!run) return;
    setAdvancing(true);
    try {
      const res = await api.advanceRun(run.id);
      addToast({
        title: "Step Advanced",
        description: res.message || "Workforce progressed forward.",
        type: "info",
      });
      await fetchState(false);
    } catch (err: any) {
      addToast({
        title: "Step Failed",
        description: err.message || "Could not advance step",
        type: "error",
      });
    } finally {
      setAdvancing(false);
    }
  };

  const handleCancel = async () => {
    if (!run) return;
    setCancelling(true);
    try {
      await api.cancelRun(run.id);
      addToast({
        title: "Execution Halted",
        description: "Task cancelled by operator.",
        type: "warning",
      });
      await fetchState(false);
    } catch (err: any) {
      addToast({
        title: "Cancel Failed",
        description: err.message || "Could not cancel task",
        type: "error",
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleApprovalDecision = async (decision: "approved" | "rejected") => {
    if (!pendingApproval) return;
    try {
      await api.submitApprovalDecision(
        pendingApproval.id,
        decision,
        decision === "approved" ? "Authorized from Task Console" : "Rejected from Console"
      );
      addToast({
        title: decision === "approved" ? "Action Authorized" : "Action Rejected",
        description: "Approval requirement resolved. Resuming execution.",
        type: decision === "approved" ? "success" : "warning",
      });
      setPendingApproval(null);
      await fetchState(false);
    } catch (err: any) {
      addToast({
        title: "Decision Error",
        description: err.message || "Could not submit approval decision",
        type: "error",
      });
    }
  };

  const handleCopyDeliverable = () => {
    if (!deliverableContent) return;
    navigator.clipboard.writeText(deliverableContent);
    setCopiedDeliverable(true);
    setTimeout(() => setCopiedDeliverable(false), 2000);
  };

  if (loading || !task) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const isCompleted = task.status === "completed" || run?.status === "completed";
  const isRunning =
    run?.status === "running" ||
    run?.status === "planning" ||
    run?.status === "queued" ||
    run?.status === "reviewing";

  // Gather research citations
  const allEvidence = agentRuns.flatMap((ar) =>
    (ar.evidence_sources || []).map((s) => ({ ...s, agent_name: ar.agent_name }))
  );

  // Reviewer audit
  const reviewerRun = agentRuns.find((ar) => ar.agent_name.toLowerCase() === "reviewer");
  const selectedArtifact = artifacts.find((a) => a.id === selectedArtifactId) || artifacts[0];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* 1. TOP HEADER & STATUS BAR */}
      <div className="rounded-2xl border border-border bg-surface-card p-6 shadow-surface space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="space-y-1.5 min-w-0 max-w-3xl">
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <Link to="/tasks" className="hover:text-text-primary transition-colors">
                Objectives
              </Link>
              <span>/</span>
              <span className="text-text-primary font-medium truncate max-w-sm">{task.title}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
              {task.title}
            </h1>

            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {task.objective}
            </p>
          </div>

          {/* Status & Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-center">
            <StatusBadge status={task.status} />

            {/* Launch button if draft */}
            {task.status === "draft" && !run && (
              <Button size="sm" variant="primary" onClick={handleStartWorkforce} loading={starting}>
                <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                Start Workforce
              </Button>
            )}

            {/* Running actions */}
            {isRunning && (
              <>
                <Button size="sm" variant="primary" onClick={handleAdvance} loading={advancing}>
                  <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                  Advance Stage
                </Button>
                <Button size="sm" variant="secondary" onClick={handleCancel} loading={cancelling}>
                  <XCircle className="w-3.5 h-3.5 mr-1 text-rose-400" />
                  Cancel
                </Button>
              </>
            )}

            {/* Completed actions */}
            {isCompleted && selectedArtifact && (
              <>
                <Button size="sm" variant="secondary" onClick={handleCopyDeliverable}>
                  {copiedDeliverable ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copy Report
                    </>
                  )}
                </Button>
                <a
                  href={api.getArtifactDownloadUrl(selectedArtifact.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download Report (.md)
                </a>
              </>
            )}
          </div>
        </div>

        {/* 6-Agent Milestone Track (Clean & Accessible) */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-accent" />
              Workforce Pipeline
            </span>
            <span className="font-mono text-[11px]">
              {agentRuns.filter((r) => r.status === "completed").length} of 6 milestones complete
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {AGENT_ORDER.map((agentKey, idx) => {
              const meta = AGENT_META[agentKey];
              const matchingRun = agentRuns.find(
                (ar) => ar.agent_name.toLowerCase() === agentKey.toLowerCase()
              );
              const Icon = meta.icon;

              const isDone = matchingRun?.status === "completed";
              const isCurrent = matchingRun?.status === "running";
              const isFailed = matchingRun?.status === "failed";

              return (
                <div
                  key={agentKey}
                  className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all ${
                    isDone
                      ? "bg-emerald-500/5 border-emerald-500/30 text-emerald-400"
                      : isCurrent
                      ? "bg-accent/15 border-accent text-white shadow-sm ring-1 ring-accent/30"
                      : isFailed
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                      : "bg-surface-elevated/40 border-border/80 text-text-muted opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-mono">0{idx + 1}</span>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold capitalize">{agentKey}</h4>
                    <span className="text-[10px] font-mono block mt-0.5">
                      {isDone ? "✓ Done" : isCurrent ? "● Running" : isFailed ? "✗ Failed" : "Queued"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. CONTROLLED AUTONOMY APPROVAL CARD (IF PAUSED) */}
      {pendingApproval && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/40 shadow-surface space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wider">
                Operator Approval Required
              </h3>
              <p className="text-xs text-text-secondary">
                Autonomous workflow paused for safety before performing a sensitive external action.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-card border border-amber-500/20 text-xs text-text-primary space-y-1.5">
            <p className="font-semibold text-white">{pendingApproval.description}</p>
            {pendingApproval.parameters && (
              <pre className="p-2.5 rounded bg-black/40 font-mono text-[11px] text-amber-200 overflow-x-auto">
                {JSON.stringify(pendingApproval.parameters, null, 2)}
              </pre>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button size="sm" variant="secondary" onClick={() => handleApprovalDecision("rejected")}>
              Reject Action
            </Button>
            <Button
              size="sm"
              variant="primary"
              className="bg-emerald-600 hover:bg-emerald-500"
              onClick={() => handleApprovalDecision("approved")}
            >
              Authorize & Proceed
            </Button>
          </div>
        </div>
      )}

      {/* 3. HERO RESULT SECTION (WHEN TASK IS COMPLETED) */}
      {isCompleted && (
        <div className="rounded-2xl border border-border bg-surface-card shadow-surface overflow-hidden space-y-0">
          {/* Deliverable Top Bar */}
          <div className="p-6 border-b border-border-subtle bg-surface-elevated/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Final Deliverable Ready
                  </span>
                  {selectedArtifact && (
                    <span className="text-xs font-mono text-text-muted">
                      {(selectedArtifact.size_bytes / 1024).toFixed(1)} KB • Markdown
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {selectedArtifact?.title || "Executive Strategy Report"}
                </h2>
              </div>

              {/* Action Buttons */}
              {selectedArtifact && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" onClick={handleCopyDeliverable}>
                    {copiedDeliverable ? (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setPreviewModalOpen(true)}>
                    <Maximize2 className="w-3.5 h-3.5 mr-1" />
                    Fullscreen
                  </Button>
                  <a
                    href={api.getArtifactDownloadUrl(selectedArtifact.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-bold bg-accent text-white hover:bg-accent-hover transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Download File (.md)
                  </a>
                </div>
              )}
            </div>

            {/* Quality Auditor Verification Badge */}
            {reviewerRun?.output_data && (
              typeof reviewerRun.output_data.score === "number" && reviewerRun.output_data.score > 0 ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-white font-medium">
                      Audited by Independent Reviewer
                    </span>
                    <span className="text-text-muted">•</span>
                    <span className="text-emerald-300 font-semibold">
                      Quality Score: {reviewerRun.output_data.score} / 10
                    </span>
                  </div>
                  <span className="text-text-secondary text-[11px]">
                    Verified against objective and research citations
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-white font-medium">
                      Template Structure Checked
                    </span>
                    <span className="text-text-muted">•</span>
                    <span className="text-amber-300 font-medium">
                      Not Fact-Verified
                    </span>
                    <span className="text-text-muted">•</span>
                    <span className="text-text-secondary">
                      Live AI Review Unavailable
                    </span>
                  </div>
                  <span className="text-text-muted text-[11px]">
                    Verified structure only. Connect GEMINI_API_KEY for live fact checking & scoring.
                  </span>
                </div>
              )
            )}
          </div>

          {/* Formatted Markdown Reader */}
          <div className="p-6 sm:p-8 bg-background/60">
            {loadingContent ? (
              <div className="py-16 text-center text-xs text-text-muted">Loading deliverable text...</div>
            ) : (
              <MarkdownViewer content={deliverableContent || ""} className="max-w-none" />
            )}
          </div>

          {/* Research Sources & Citations Box */}
          {allEvidence.length > 0 && (
            <div className="p-6 border-t border-border-subtle bg-surface-elevated/20 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-2">
                <Search className="w-4 h-4 text-accent" />
                {allEvidence.some((ev) => !(ev.reliability === "unverified" || (ev as any).reliability_score === 0 || (ev.title && ev.title.includes("[Offline Template]")) || (ev.url && ev.url.includes("agentos.ai/docs"))))
                  ? `Live Web Sources & Retrieved Evidence (${allEvidence.length})`
                  : `Research Sources & Templates (${allEvidence.length}) — Offline Mode`}
              </h3>

              {allEvidence.some((ev) => !(ev.reliability === "unverified" || (ev as any).reliability_score === 0 || (ev.title && ev.title.includes("[Offline Template]")) || (ev.url && ev.url.includes("agentos.ai/docs")))) ? (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Live Web Search: Authentic URLs and excerpts retrieved directly from web sources.</span>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Offline Research Mode: Live web search was unperformed or unconfigured. Citations below are structural templates for evidence capture, not empirical findings.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {allEvidence.map((ev, i) => {
                  const isTemplate =
                    ev.reliability === "unverified" ||
                    (ev as any).reliability_score === 0 ||
                    (ev.title && ev.title.includes("[Offline Template]")) ||
                    (ev.url && ev.url.includes("agentos.ai/docs"));
                  return (
                    <a
                      key={i}
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border/80 hover:border-accent/40 transition-colors group flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-white group-hover:text-accent transition-colors line-clamp-1">
                            {ev.title}
                          </span>
                          {isTemplate ? (
                            <span className="px-1.5 py-0.2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[9px] font-mono shrink-0">
                              Offline Template
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-mono shrink-0">
                              Live Web Source
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                          {ev.snippet}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-text-muted group-hover:text-accent shrink-0 mt-0.5" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. RUNNING STATE PLACEHOLDER (WHEN IN PROGRESS) */}
      {!isCompleted && isRunning && (
        <div className="p-12 rounded-2xl border border-border bg-surface-card text-center space-y-4 shadow-surface">
          <div className="w-12 h-12 rounded-2xl bg-accent/15 border border-accent/20 flex items-center justify-center text-accent mx-auto animate-pulse">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Workforce Is In Progress</h3>
            <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
              Specialized agents are sequentially researching, analyzing, and synthesizing your deliverable.
              Click "Advance Stage" above or monitor live progression.
            </p>
          </div>
        </div>
      )}

      {/* 5. ADVANCED TELEMETRY & DIAGNOSTICS (COLLAPSIBLE / NON-INTRUSIVE) */}
      <details className="rounded-2xl border border-border bg-surface-card p-5 shadow-sm group">
        <summary className="text-xs font-mono uppercase tracking-wider text-text-muted font-bold cursor-pointer flex items-center justify-between list-none">
          <span className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-accent" />
            Advanced Execution Telemetry & Diagnostics
          </span>
          <span className="text-[11px] text-accent group-open:rotate-180 transition-transform">
            <ChevronDown className="w-4 h-4" />
          </span>
        </summary>

        <div className="pt-4 space-y-4 text-xs border-t border-border-subtle mt-3">
          {/* Token expenditure */}
          {run && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/40 border border-border">
              <span className="text-text-muted">Total Token Expenditure:</span>
              <span className="font-mono text-white font-semibold">{run.token_usage_total} tokens</span>
            </div>
          )}

          {/* Event Stream */}
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase text-text-muted block font-semibold">
              Execution Event Log ({events.length})
            </span>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {events.map((ev) => (
                <div key={ev.id} className="p-2.5 rounded-lg bg-background border border-border/70 text-xs font-mono space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-text-muted">
                    <span className="text-accent">[{ev.event_type}] {ev.agent_name || "system"}</span>
                    <span>{formatDate(ev.created_at)}</span>
                  </div>
                  <p className="text-text-primary text-[11px]">{ev.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </details>

      {/* 6. FULLSCREEN PREVIEW MODAL */}
      {previewModalOpen && selectedArtifact && (
        <Dialog
          isOpen={true}
          onClose={() => setPreviewModalOpen(false)}
          title={selectedArtifact.title}
          description="Full Document Preview"
          size="4xl"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border text-xs text-text-muted">
              <span>Size: {(selectedArtifact.size_bytes / 1024).toFixed(1)} KB</span>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="secondary" onClick={handleCopyDeliverable}>
                  {copiedDeliverable ? "Copied" : "Copy"}
                </Button>
                <a
                  href={api.getArtifactDownloadUrl(selectedArtifact.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  Download
                </a>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-background border border-border max-h-[70vh] overflow-y-auto">
              <MarkdownViewer content={deliverableContent || ""} />
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
