import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users2,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Shield,
  Cpu,
  Layers,
  Sparkles,
  Copy,
  Check,
  CheckCircle,
  FileCode,
  ExternalLink,
  ChevronRight,
  Info,
  Terminal,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";
import { AgentMetadata } from "../../types";

const STAGE_ORDER = ["planner", "researcher", "analyst", "developer", "writer", "reviewer"] as const;

interface StageDetails {
  id: string;
  name: string;
  title: string;
  step: string;
  accent: string;
  bgGlow: string;
  borderAccent: string;
  icon: any;
  inputContract: string;
  outputContract: string;
  securityGate: string;
}

const STAGE_DATA: Record<string, StageDetails> = {
  planner: {
    id: "planner",
    name: "Planner",
    title: "Chief Planner",
    step: "01",
    accent: "text-blue-400",
    bgGlow: "bg-blue-500/10",
    borderAccent: "border-blue-500/30",
    icon: Compass,
    inputContract: "Raw operator objective, constraints, and target deliverables",
    outputContract: "JSON schema blueprint with stage dependencies & sub-goals",
    securityGate: "Read-only orchestration planning; no external state modifications",
  },
  researcher: {
    id: "researcher",
    name: "Researcher",
    title: "Intelligence Researcher",
    step: "02",
    accent: "text-sky-400",
    bgGlow: "bg-sky-500/10",
    borderAccent: "border-sky-500/30",
    icon: Search,
    inputContract: "Search queries, intelligence domains & focus requirements",
    outputContract: "Evidence dossier with authentic URLs, quotes & reliability scores",
    securityGate: "Outbound read-only web queries; SSRF protection & domain sandboxing",
  },
  analyst: {
    id: "analyst",
    name: "Analyst",
    title: "Data Analyst",
    step: "03",
    accent: "text-emerald-400",
    bgGlow: "bg-emerald-500/10",
    borderAccent: "border-emerald-500/30",
    icon: BarChart3,
    inputContract: "Verified research citations, market metrics & raw evidence",
    outputContract: "Quantitative TAM/SAM/SOM, competitor matrix & risk evaluations",
    securityGate: "Deterministic computation; strict hallucination minimization",
  },
  developer: {
    id: "developer",
    name: "Developer",
    title: "Systems Engineer",
    step: "04",
    accent: "text-purple-400",
    bgGlow: "bg-purple-500/10",
    borderAccent: "border-purple-500/30",
    icon: Code2,
    inputContract: "System requirements, domain data models & integration needs",
    outputContract: "Software schemas, API specifications & infrastructure blueprints",
    securityGate: "Code generation containment; destructive deployments trigger human gating",
  },
  writer: {
    id: "writer",
    name: "Writer",
    title: "Executive Author",
    step: "05",
    accent: "text-amber-400",
    bgGlow: "bg-amber-500/10",
    borderAccent: "border-amber-500/30",
    icon: FileText,
    inputContract: "Synthesized multi-stage models, technical specs & ground-truth evidence",
    outputContract: "Publication-grade executive briefing in GitHub-Flavored Markdown",
    securityGate: "Artifact path validation; strict output directory boundary containment",
  },
  reviewer: {
    id: "reviewer",
    name: "Reviewer",
    title: "Independent Auditor",
    step: "06",
    accent: "text-rose-400",
    bgGlow: "bg-rose-500/10",
    borderAccent: "border-rose-500/30",
    icon: CheckCircle2,
    inputContract: "Final deliverable artifact + original objective + evidence citations",
    outputContract: "Independent quality assurance score, compliance report & certification",
    securityGate: "Terminal verification gate; rejects ungrounded claims or schema drift",
  },
};

export function AgentsPage() {
  const { addToast } = useToast();
  const [agents, setAgents] = useState<AgentMetadata[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("planner");
  const [detailedAgent, setDetailedAgent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    let isMounted = true;
    api
      .listAgents()
      .then((data) => {
        if (isMounted) {
          setAgents(data);
          if (data.length > 0) {
            setSelectedAgentId(data[0].id);
          }
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch detailed spec whenever selected agent changes
  useEffect(() => {
    if (!selectedAgentId) return;
    let isMounted = true;
    setDetailLoading(true);
    api
      .getAgent(selectedAgentId)
      .then((res) => {
        if (isMounted) setDetailedAgent(res);
      })
      .catch((err) => {
        console.error("Failed to load agent details:", err);
      })
      .finally(() => {
        if (isMounted) setDetailLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedAgentId]);

  const handleCopyPrompt = () => {
    if (!detailedAgent?.system_prompt_summary) return;
    navigator.clipboard.writeText(detailedAgent.system_prompt_summary);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];
  const selectedStage = STAGE_DATA[selectedAgentId] || STAGE_DATA.planner;

  return (
    <div className="space-y-6">
      {/* 1. HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-subtle pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-text-accent">
              Workforce Architecture & Contracts
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Six-Agent Autonomous Orchestration Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
            Specialized autonomous agents collaborating through strictly validated sequential handoffs. Each agent executes a dedicated operational mandate under controlled autonomy.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link to="/tasks/new">
            <Button size="sm" variant="primary" className="font-semibold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Assign Objective
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. SIGNATURE INTERACTIVE PIPELINE TRACK */}
      <div className="rounded-2xl border border-border bg-surface-card p-5 space-y-4 shadow-surface">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase font-mono font-semibold tracking-wider text-text-muted flex items-center gap-2">
            <Layers className="w-4 h-4 text-accent" />
            Sequential Execution Trajectory (Click any stage to inspect contract)
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
            6 Specialized Roles Configured
          </span>
        </div>

        {/* Connected Horizontal Stage Pipeline */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
          {STAGE_ORDER.map((stageKey, idx) => {
            const stage = STAGE_DATA[stageKey];
            const matchingAgent = agents.find((a) => a.id.toLowerCase() === stageKey.toLowerCase());
            const Icon = stage.icon;
            const isSelected = selectedAgentId === stageKey;

            return (
              <button
                key={stageKey}
                type="button"
                onClick={() => setSelectedAgentId(stageKey)}
                className={`p-3.5 rounded-xl border text-left transition-all duration-200 relative group flex flex-col justify-between ${
                  isSelected
                    ? "bg-surface-elevated border-accent shadow-glow ring-1 ring-accent/40"
                    : "bg-surface-elevated/40 hover:bg-surface-elevated border-border/80 hover:border-border-strong opacity-80 hover:opacity-100"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-mono text-text-muted">
                      {stage.step}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105 ${
                        isSelected
                          ? `${stage.bgGlow} ${stage.accent} border ${stage.borderAccent}`
                          : "bg-white/5 text-text-muted"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-xs font-bold text-white tracking-tight capitalize">
                    {matchingAgent?.name || stage.name}
                  </h3>
                  <p className={`text-[10px] font-semibold mt-0.5 truncate ${stage.accent}`}>
                    {stage.title}
                  </p>
                </div>

                <div className="mt-4 pt-2 border-t border-border/50 flex items-center justify-between text-[10px] font-mono">
                  <span className={isSelected ? "text-accent font-semibold" : "text-text-muted"}>
                    {isSelected ? "Inspecting" : "Standby"}
                  </span>
                  <ChevronRight className={`w-3 h-3 transition-transform ${isSelected ? "text-accent translate-x-0.5" : "text-text-muted"}`} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. DEEP SPECIFICATION & CONTRACT INSPECTOR (FOR SELECTED AGENT) */}
      <div className="rounded-2xl border border-border bg-surface-card p-6 space-y-6 shadow-surface">
        {/* Inspector Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedStage.bgGlow} ${selectedStage.accent} border ${selectedStage.borderAccent} shrink-0 shadow-sm`}>
              {React.createElement(selectedStage.icon, { className: "w-6 h-6" })}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent font-semibold">
                  Stage {selectedStage.step} of 06
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                  Schema Validated
                </span>
              </div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {selectedAgent?.name} — {selectedAgent?.title}
              </h2>
              <p className="text-xs text-text-secondary mt-1 max-w-2xl leading-relaxed">
                {selectedAgent?.role_description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <Link to={`/agents/${selectedAgentId}`}>
              <Button size="xs" variant="secondary">
                <ExternalLink className="w-3.5 h-3.5 mr-1" />
                Dedicated Page
              </Button>
            </Link>
          </div>
        </div>

        {/* 2-Column Inspector: Handshake Contracts & Core Competencies */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Handshake Data Contracts */}
          <div className="p-4 rounded-xl border border-border bg-surface-elevated/40 space-y-3.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5 font-semibold">
              <Terminal className="w-3.5 h-3.5 text-accent" />
              Stage Handshake & Schema Contracts
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-background/80 border border-border space-y-1">
                <span className="text-[10px] uppercase font-mono font-semibold text-text-muted block">
                  &larr; Ingested Input Contract
                </span>
                <p className="text-text-primary leading-relaxed">
                  {selectedStage.inputContract}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-background/80 border border-border space-y-1">
                <span className="text-[10px] uppercase font-mono font-semibold text-accent block">
                  &rarr; Downstream Output Contract
                </span>
                <p className="text-text-primary leading-relaxed">
                  {selectedStage.outputContract}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-background/80 border border-border space-y-1">
                <span className="text-[10px] uppercase font-mono font-semibold text-amber-400 block">
                  Controlled Autonomy Safety Boundary
                </span>
                <p className="text-text-secondary text-[11px] leading-relaxed">
                  {selectedStage.securityGate}
                </p>
              </div>
            </div>
          </div>

          {/* Core Competencies Checklist */}
          <div className="p-4 rounded-xl border border-border bg-surface-elevated/40 space-y-3.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Operational Capabilities & Tool Grants
            </h3>

            <div className="space-y-2 pt-1">
              {selectedAgent?.capabilities?.map((cap: string, i: number) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg bg-background/80 border border-border text-xs text-text-primary"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{cap}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* System Prompt Instruction Directive Blueprint */}
        <div className="p-4 rounded-xl border border-border bg-surface-elevated/40 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5 font-semibold">
              <FileCode className="w-3.5 h-3.5 text-accent" />
              System Directive Instruction Blueprint
            </h3>
            <Button size="xs" variant="secondary" onClick={handleCopyPrompt}>
              {copiedPrompt ? (
                <>
                  <Check className="w-3 h-3 mr-1 text-emerald-400" />
                  Copied Directive
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 mr-1" />
                  Copy Directive
                </>
              )}
            </Button>
          </div>

          <div className="p-3.5 rounded-lg bg-background border border-border font-mono text-[11px] text-text-secondary leading-relaxed overflow-x-auto max-h-56">
            {detailLoading ? (
              <div className="py-8 text-center text-xs text-text-muted">Loading directive blueprint...</div>
            ) : (
              <pre className="whitespace-pre-wrap">{detailedAgent?.system_prompt_summary || "No system directive recorded."}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
