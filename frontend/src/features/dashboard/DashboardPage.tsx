import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Play,
  ArrowRight,
  Clock,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  ShieldAlert,
  ChevronRight,
  Lightbulb,
  FileCheck,
  Bot,
  HelpCircle,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useWorkspace, useAuth } from "../../app/providers";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";
import { Task, Approval, Limits } from "../../types";
import { formatDate } from "../../lib/utils";

const SUGGESTED_OBJECTIVES = [
  {
    title: "Research EV adoption in India and infrastructure bottlenecks",
    objective: "Research the electric vehicle market in India, identifying charging infrastructure bottlenecks, fleet adoption gaps, target demographics, and commercial risks.",
  },
  {
    title: "Analyze cybersecurity risks in autonomous AI agents",
    objective: "Analyze cybersecurity risks in autonomous AI agents, cataloging indirect prompt injection vectors, excessive tool agency, and mitigation architectures.",
  },
  {
    title: "Create a technical project plan for a student productivity app",
    objective: "Create a full product requirements document (PRD) and 6-week technical MVP implementation plan for an offline-first student productivity app.",
  },
  {
    title: "Prepare an executive business proposal for a new SaaS product",
    objective: "Create an executive business proposal for a new B2B SaaS platform with competitive differentiation, pricing model, and multi-tenant cloud architecture.",
  },
];

const AGENTS = [
  { name: "Planner", role: "Milestone Architect", icon: Compass, desc: "Decomposes your goal into structured milestones" },
  { name: "Researcher", role: "Intelligence Scout", icon: Search, desc: "Gathers verified web evidence & real citations" },
  { name: "Analyst", role: "Strategy Analyst", icon: BarChart3, desc: "Identifies competitors, market gaps, & moats" },
  { name: "Developer", role: "Systems Engineer", icon: Code2, desc: "Designs architectures, schemas, & API contracts" },
  { name: "Writer", role: "Executive Author", icon: FileText, desc: "Drafts publication-grade Markdown reports" },
  { name: "Reviewer", role: "Quality Auditor", icon: CheckCircle2, desc: "Audits deliverable structure & verifies compliance" },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { addToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [loading, setLoading] = useState(true);

  // Objective input state
  const [objectiveText, setObjectiveText] = useState("");
  const [deploying, setDeploying] = useState(false);
  const [isConversationalInput, setIsConversationalInput] = useState(false);

  useEffect(() => {
    if (!currentWorkspace) return;

    let isMounted = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [tasksRes, approvalsRes, limitsRes] = await Promise.all([
          api.listTasks(currentWorkspace.id),
          api.listApprovals(currentWorkspace.id, "pending"),
          api.getLimits(currentWorkspace.id),
        ]);

        if (isMounted) {
          setTasks(tasksRes.items || []);
          setApprovals(approvalsRes || []);
          setLimits(limitsRes || null);
        }
      } catch (err) {
        console.error("Dashboard load error:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [currentWorkspace]);

  // Check if input looks like a conversational greeting
  const handleInputChange = (val: string) => {
    setObjectiveText(val);
    const lower = val.trim().toLowerCase();
    const isGreeting =
      /^(hi|hello|hey|howdy|how are you|what is agentos|help me)\b/.test(lower) ||
      (lower.endsWith("?") && lower.length < 25);
    setIsConversationalInput(isGreeting && val.trim().length > 0);
  };

  const handleDeploy = async (e?: React.FormEvent, presetObjective?: string) => {
    if (e) e.preventDefault();
    if (!currentWorkspace) return;

    const rawObjective = (presetObjective || objectiveText).trim();
    if (!rawObjective) {
      addToast({
        title: "Objective Required",
        description: "Please describe what you want the AI workforce to accomplish.",
        type: "warning",
      });
      return;
    }

    if (isConversationalInput && !presetObjective) {
      addToast({
        title: "Conversational Query Detected",
        description:
          "It looks like you typed a greeting or question. Use the AgentOS Assistant (bottom right) for questions, or enter a research/strategic objective below.",
        type: "info",
      });
      return;
    }

    setDeploying(true);
    try {
      // Derive clean title
      const title = rawObjective.length > 60 ? `${rawObjective.slice(0, 57)}...` : rawObjective;

      const task = await api.createTask({
        workspace_id: currentWorkspace.id,
        title,
        objective: rawObjective,
      });

      await api.executeTask(task.id);
      addToast({
        title: "Workforce Deployed",
        description: `Autonomous agent team initialized for "${task.title}".`,
        type: "success",
      });
      navigate(`/tasks/${task.id}`);
    } catch (err: any) {
      addToast({
        title: "Deployment Failed",
        description: err.message || "Could not launch workforce execution",
        type: "error",
      });
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* 1. WELCOME & EXPLANATION HEADER */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-text-accent">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>Autonomous AI Workforce</span>
          <span className="text-text-muted">•</span>
          <span className="text-text-secondary">{currentWorkspace?.name || "Workspace"}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Welcome, {user?.full_name?.split(" ")[0] || "Operator"}
        </h1>
        <p className="text-sm text-text-secondary max-w-2xl leading-relaxed">
          Describe an objective below. A coordinated team of 6 specialized autonomous agents will plan milestones,
          gather verified web research, build technical specifications, and author publication-ready deliverables.
        </p>
      </div>

      {/* 2. PENDING APPROVAL ALERT (IF ANY ACTIONS PAUSED) */}
      {approvals.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Action Requires Your Authorization ({approvals.length} Pending)
              </h4>
              <p className="text-xs text-text-secondary mt-0.5">
                Controlled Autonomy paused an execution before performing a high-impact action.
              </p>
            </div>
          </div>
          <Link to="/approvals" className="shrink-0">
            <Button size="sm" variant="primary" className="bg-amber-600 hover:bg-amber-500 border-amber-500/40 text-xs">
              Review & Authorize
            </Button>
          </Link>
        </div>
      )}

      {/* 3. PRIMARY HERO: OBJECTIVE INPUT & WORKFORCE LAUNCHER */}
      <div className="rounded-2xl border border-border bg-surface-card p-6 shadow-surface space-y-4 relative overflow-hidden">
        <div className="space-y-1">
          <label htmlFor="objective-input" className="text-sm font-bold text-white flex items-center gap-2">
            <span>What do you want AgentOS to accomplish?</span>
          </label>
          <p className="text-xs text-text-muted">
            Enter any market research, strategic analysis, startup proposal, or software specification objective.
          </p>
        </div>

        <form onSubmit={(e) => handleDeploy(e)} className="space-y-3">
          <div className="relative">
            <textarea
              id="objective-input"
              rows={3}
              placeholder="Describe what you want AgentOS to accomplish (e.g. 'Research EV charging in India and prepare a competitor analysis')..."
              value={objectiveText}
              onChange={(e) => handleInputChange(e.target.value)}
              className="w-full bg-background/90 border border-border rounded-xl p-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-none transition-all"
            />
          </div>

          {/* Conversational Greeting Notice */}
          {isConversationalInput && (
            <div className="p-3 rounded-xl bg-accent/10 border border-accent/20 flex items-start gap-2.5 text-xs text-text-secondary animate-in fade-in duration-150">
              <Bot className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="text-white font-medium">Looking for quick answers or help?</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  This input box deploys the 6-agent workforce to execute deep deliverables. For general questions about
                  AgentOS, use the <strong className="text-text-accent">Ask AgentOS</strong> assistant in the bottom right!
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <span>Need ideas?</span>
              <span className="text-text-secondary">Click an example below to fill:</span>
            </div>

            <Button
              type="submit"
              size="md"
              variant="primary"
              loading={deploying}
              disabled={!objectiveText.trim()}
              className="font-semibold shadow-sm"
            >
              <Play className="w-4 h-4 mr-1.5 fill-current" />
              Deploy Workforce
            </Button>
          </div>
        </form>

        {/* Clickable Example Objectives */}
        <div className="pt-2 border-t border-border-subtle space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            Example Objectives:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUGGESTED_OBJECTIVES.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleDeploy(undefined, preset.objective)}
                className="text-left p-2.5 rounded-xl bg-surface-elevated/40 hover:bg-surface-elevated border border-border/80 hover:border-accent/40 text-xs text-text-secondary hover:text-white transition-all group flex items-start justify-between gap-2"
              >
                <span className="line-clamp-2 leading-relaxed">{preset.title}</span>
                <ArrowRight className="w-3.5 h-3.5 text-text-muted group-hover:text-accent shrink-0 mt-0.5 transition-colors" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. RECENT OBJECTIVES & DELIVERABLES */}
      <div className="rounded-2xl border border-border bg-surface-card p-6 shadow-surface space-y-4">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Recent Deliverables & Tasks</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Access your completed intelligence reports, technical dossiers, and active runs
            </p>
          </div>
          <Link to="/tasks" className="text-xs text-accent hover:underline flex items-center gap-1 font-semibold">
            <span>View All ({tasks.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 py-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-text-muted mx-auto">
              <FileCheck className="w-6 h-6 text-accent" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">No Objectives Run Yet</h4>
              <p className="text-xs text-text-secondary max-w-sm mx-auto leading-relaxed">
                Enter an objective in the box above or click one of the suggested examples to deploy your first autonomous
                agent team.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tasks.slice(0, 5).map((task) => {
              const isCompleted = task.status === "completed";
              const isRunning = task.status === "running";

              return (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-elevated/40 hover:bg-surface-elevated border border-border/80 hover:border-accent/40 transition-all gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={task.status} />
                      <span className="text-[11px] text-text-muted flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDate(task.created_at)}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-white truncate">{task.title}</h4>
                    <p className="text-xs text-text-secondary line-clamp-1 leading-relaxed">{task.objective}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <Link
                      to={`/tasks/${task.id}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        isCompleted
                          ? "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : isRunning
                          ? "bg-accent/15 hover:bg-accent/25 text-text-accent border border-accent/30 animate-pulse"
                          : "bg-surface-elevated hover:bg-surface-hover text-text-primary border border-border"
                      }`}
                    >
                      <span>{isCompleted ? "View Deliverable" : isRunning ? "View Live Progress" : "Open Workspace"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. SIMPLIFIED WORKFORCE TEAM OVERVIEW */}
      <div className="rounded-2xl border border-border bg-surface-card p-6 shadow-surface space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Your 6-Agent AI Workforce</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Each agent owns a distinct competency in your execution pipeline
            </p>
          </div>
          <Link to="/agents" className="text-xs text-accent hover:underline font-semibold">
            View Full Workforce Directory
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {AGENTS.map((agent, idx) => {
            const Icon = agent.icon;
            return (
              <div
                key={agent.name}
                className="p-3.5 rounded-xl border border-border/80 bg-surface-elevated/40 flex flex-col justify-between space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-text-muted">0{idx + 1}</span>
                  <div className="w-7 h-7 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">{agent.name}</h3>
                  <p className="text-[10px] text-accent font-medium">{agent.role}</p>
                  <p className="text-[10px] text-text-muted mt-1 line-clamp-2 leading-relaxed">{agent.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
