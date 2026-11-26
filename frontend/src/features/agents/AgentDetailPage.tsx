import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  Shield,
  Code,
  Sparkles,
  Copy,
  Check,
  CheckCircle,
  Cpu,
  Layers,
  ChevronRight,
  Terminal,
  ShieldCheck,
  FileCode,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { api } from "../../services/api";

const STAGES = [
  { id: "planner", name: "Planner", title: "Chief Planner", icon: Compass, step: "01", accent: "text-blue-400", bgGlow: "bg-blue-500/10", border: "border-blue-500/30" },
  { id: "researcher", name: "Researcher", title: "Intelligence Researcher", icon: Search, step: "02", accent: "text-sky-400", bgGlow: "bg-sky-500/10", border: "border-sky-500/30" },
  { id: "analyst", name: "Analyst", title: "Data Analyst", icon: BarChart3, step: "03", accent: "text-emerald-400", bgGlow: "bg-emerald-500/10", border: "border-emerald-500/30" },
  { id: "developer", name: "Developer", title: "Systems Engineer", icon: Code2, step: "04", accent: "text-purple-400", bgGlow: "bg-purple-500/10", border: "border-purple-500/30" },
  { id: "writer", name: "Writer", title: "Executive Author", icon: FileText, step: "05", accent: "text-amber-400", bgGlow: "bg-amber-500/10", border: "border-amber-500/30" },
  { id: "reviewer", name: "Reviewer", title: "Independent Auditor", icon: CheckCircle2, step: "06", accent: "text-rose-400", bgGlow: "bg-rose-500/10", border: "border-rose-500/30" },
];

export function AgentDetailPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const [agent, setAgent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (!agentId) return;
    setLoading(true);
    api
      .getAgent(agentId)
      .then(setAgent)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [agentId]);

  const handleCopyPrompt = () => {
    if (!agent?.system_prompt_summary) return;
    navigator.clipboard.writeText(agent.system_prompt_summary);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const currentStage = STAGES.find((s) => s.id.toLowerCase() === agentId?.toLowerCase()) || STAGES[0];
  const Icon = currentStage.icon;

  if (loading || !agent) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <CardSkeleton />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <Link to="/agents" className="hover:text-text-primary transition-colors flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            AI Workforce Pipeline
          </Link>
          <span>/</span>
          <span className="text-text-primary font-medium">{agent.name}</span>
        </div>

        {/* Quick jump pills to other stages */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {STAGES.map((s) => (
            <Link
              key={s.id}
              to={`/agents/${s.id}`}
              className={`px-2 py-1 rounded-md text-[10px] font-mono transition-all ${
                s.id.toLowerCase() === agentId?.toLowerCase()
                  ? "bg-accent text-white font-semibold"
                  : "bg-surface-elevated text-text-muted hover:text-text-primary"
              }`}
            >
              {s.step} {s.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Agent Specification Profile Card */}
      <div className="p-6 rounded-2xl bg-surface-card border border-border shadow-surface space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${currentStage.bgGlow} ${currentStage.accent} border ${currentStage.border} shrink-0 shadow-sm`}>
              <Icon className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent font-semibold">
                  Stage {currentStage.step} of 06
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                  Active in Orchestrator
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{agent.name}</h1>
              <p className={`text-xs font-semibold ${currentStage.accent}`}>{agent.title}</p>
            </div>
          </div>

          <Link to="/tasks/new">
            <Button size="sm" variant="primary" className="font-semibold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Assign Direct Objective
            </Button>
          </Link>
        </div>

        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block mb-1">
            Mandate & Scope
          </span>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            {agent.role_description}
          </p>
        </div>
      </div>

      {/* Two Column Grid: Handshake & Competencies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Competencies */}
        <div className="p-5 rounded-2xl bg-surface-card border border-border shadow-surface space-y-3.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Operational Competencies & Tool Grants
          </h3>

          <div className="space-y-2 pt-1">
            {agent.capabilities?.map((cap: string, i: number) => (
              <div
                key={i}
                className="flex items-start gap-2.5 p-2.5 rounded-lg bg-surface-elevated/50 border border-border text-xs text-text-primary"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{cap}</span>
              </div>
            ))}
          </div>
        </div>

        {/* System Prompt Instruction Directive */}
        <div className="p-5 rounded-2xl bg-surface-card border border-border shadow-surface space-y-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2">
              <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted flex items-center gap-2 font-semibold">
                <FileCode className="w-4 h-4 text-accent" />
                Instruction Directive Blueprint
              </h3>
              <Button size="xs" variant="secondary" onClick={handleCopyPrompt}>
                {copiedPrompt ? (
                  <>
                    <Check className="w-3 h-3 mr-1 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="p-3.5 rounded-xl bg-background border border-border font-mono text-[11px] text-text-secondary leading-relaxed overflow-x-auto max-h-72">
              <pre className="whitespace-pre-wrap">{agent.system_prompt_summary}</pre>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-elevated/40 border border-border/80 text-[11px] text-text-muted flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Controlled autonomy intercepts sensitive actions for operator approval.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
