import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Search,
  CheckCircle2,
  Users2,
  Compass,
  BarChart3,
  Code2,
  FileText,
  Clock,
  Layers,
  Check,
  ChevronDown,
  Lock,
  ExternalLink,
  ShieldAlert,
  Terminal,
  Cpu,
  Building,
  AlertTriangle,
  Activity,
  FileCode,
  Maximize2,
  Eye,
  Database,
  Key,
  Zap,
  Globe,
  Award,
  BookOpen,
} from "lucide-react";
import { Button } from "../../components/ui/Button";

// The 6 Specialized Workforce Agents
const AGENT_WORKFORCE = [
  {
    key: "planner",
    name: "Planner",
    role: "Chief Workforce Architect",
    icon: Compass,
    accent: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    badge: "Stage 01",
    focus: "Milestone Decomposition",
    desc: "Deconstructs high-order strategic objectives into structured execution phases, defines dependency graphs, and establishes strict validation boundaries.",
    input: "User natural language objective",
    output: "Pydantic milestone plan & stage contracts",
  },
  {
    key: "researcher",
    name: "Researcher",
    role: "Intelligence Researcher",
    icon: Search,
    accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
    badge: "Stage 02",
    focus: "Live Ground-Truth Citations",
    desc: "Executes real-time DuckDuckGo web queries, filters for authoritative domain provenance, gathers verbatim evidence snippets, and evaluates source reliability.",
    input: "Planner research targets",
    output: "Verified URLs, reliability scores, and evidence excerpts",
  },
  {
    key: "analyst",
    name: "Analyst",
    role: "Market & Data Strategist",
    icon: BarChart3,
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    badge: "Stage 03",
    focus: "Quantitative Market Synthesis",
    desc: "Synthesizes market data into quantified TAM/SAM/SOM sizing models, competitive moat matrices, structural gap analyses, and financial projections.",
    input: "Raw research evidence package",
    output: "Competitive matrices, TAM sizing, risk mitigation maps",
  },
  {
    key: "developer",
    name: "Developer",
    role: "Systems & Technical Architect",
    icon: Code2,
    accent: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    badge: "Stage 04",
    focus: "Technical Specifications & Schemas",
    desc: "Architects relational database models, API endpoint contracts, cloud deployment topologies, and technical feasibility blueprints.",
    input: "Functional requirements & analysis models",
    output: "Relational schema definitions, REST specs, system blueprints",
  },
  {
    key: "writer",
    name: "Writer",
    role: "Executive Author",
    icon: FileText,
    accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    badge: "Stage 05",
    focus: "Publication-Grade Deliverables",
    desc: "Authoritative synthesis of upstream findings into publication-ready executive briefs, dossiers, and strategic deliverables with preserved evidence footnotes.",
    input: "Consolidated handoffs from all prior stages",
    output: "Publication-grade GitHub Flavored Markdown artifact",
  },
  {
    key: "reviewer",
    name: "Reviewer",
    role: "Independent QA Auditor",
    icon: CheckCircle2,
    accent: "text-rose-400 bg-rose-500/10 border-rose-500/20",
    badge: "Stage 06",
    focus: "Terminal Quality & Schema Audit",
    desc: "Independently audits final deliverables against original objectives and research citations. Scores quality up to 10.0 and issues pass/fail certification.",
    input: "Final draft deliverable & raw evidence",
    output: "Pydantic audit score, compliance status, revision directives",
  },
];

// Workflow Steps (Section E)
const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Define High-Order Objective",
    desc: "State your target in plain natural language (e.g. 'Evaluate the AI Education Market in India and prepare a startup opportunity report').",
    agent: "Operator Ingestion",
  },
  {
    step: "02",
    title: "Architect Milestone Plan",
    desc: "The Chief Planner deconstructs the objective into sequential dependency stages, assigns sub-goals, and establishes execution limits.",
    agent: "Planner Agent",
  },
  {
    step: "03",
    title: "Gather Live Web Evidence",
    desc: "The Intelligence Researcher queries live DuckDuckGo search indexes, extracts verbatim quotes, and preserves clickable source URLs.",
    agent: "Researcher Agent",
  },
  {
    step: "04",
    title: "Synthesize Market & TAM",
    desc: "The Data Analyst models market sizing (TAM/SAM/SOM), profiles competitors, and quantifies market gaps using gathered citations.",
    agent: "Analyst Agent",
  },
  {
    step: "05",
    title: "Specify Technical Architecture",
    desc: "The Systems Engineer formulates relational database schemas, REST endpoints, and architectural components required for execution.",
    agent: "Developer Agent",
  },
  {
    step: "06",
    title: "Author Strategic Brief",
    desc: "The Executive Author synthesizes all upstream findings into a cohesive, publication-ready dossier with citations and executive recommendations.",
    agent: "Writer Agent",
  },
  {
    step: "07",
    title: "Audit & Certify Quality",
    desc: "The Independent Reviewer verifies claims against research evidence, scores quality out of 10.0, and generates permanent downloadable artifacts.",
    agent: "Reviewer Agent",
  },
];

// Use Cases (Section I)
const USE_CASES = [
  {
    icon: BarChart3,
    title: "Venture & Market Due Diligence",
    tag: "Market Intelligence",
    desc: "Conduct comprehensive market analysis in minutes. The workforce sizes TAM, maps direct competitors, identifies customer pain points, and outlines go-to-market strategies.",
    example: "Evaluating Indian AI EdTech market dynamics, pricing structures, and competitive consolidation.",
  },
  {
    icon: Code2,
    title: "Autonomous Systems Architecture",
    tag: "Engineering & Tech",
    desc: "Design resilient software systems without guesswork. Generate relational database contracts, REST endpoints, state-machine orchestration, and cloud topologies.",
    example: "Multi-agent code review platform architecture with PostgreSQL schemas and JWT auth.",
  },
  {
    icon: ShieldCheck,
    title: "Regulatory & Compliance Investigation",
    tag: "Governance & Risk",
    desc: "Navigate complex regulatory landscapes. Identify jurisdictional compliance requirements, security vulnerability factors, and audit risk mitigation directives.",
    example: "EU AI Act compliance audit framework for automated financial decision models.",
  },
];

// FAQs (Section K)
const FAQS = [
  {
    q: "How does AgentOS minimize AI hallucinations and ungrounded claims?",
    a: "Unlike single-prompt chatbots that generate content in isolation, AgentOS binds agents to structured Pydantic v2 schemas. The Writer agent is constrained to findings gathered by the live Researcher agent, and an independent Reviewer auditor verifies deliverable structure and citation provenance before completing the deliverable.",
  },
  {
    q: "What is Controlled Autonomy and how does it protect external systems?",
    a: "Controlled Autonomy is server-enforced human-in-the-loop governance. During execution, actions that alter external state (e.g. database writes, sending emails, or payments) are intercepted by the backend state machine. Execution halts in 'waiting_approval' until an authenticated workspace operator explicitly signs off.",
  },
  {
    q: "Are web search results genuinely live or simulated?",
    a: "AgentOS connects directly to the live DuckDuckGo Search API. It extracts real titles, authoritative source URLs, and verbatim snippets from current indexed web pages. Every citation presented in the workspace can be clicked and independently verified.",
  },
  {
    q: "How does sequential workflow orchestration compare to multi-agent chat rooms?",
    a: "Chat room architectures often devolve into conversational loops, race conditions, and uncontrolled token consumption. AgentOS uses a deterministic sequential state machine (Planner → Researcher → Analyst → Developer → Writer → Reviewer). Each stage produces structured JSON handoff data that feeds cleanly into the next specialist.",
  },
  {
    q: "How are workspaces isolated for teams?",
    a: "AgentOS enforces strict multi-tenant isolation at the database layer. All tasks, workflow runs, agent executions, artifacts, and token metrics are foreign-key scoped to your active workspace. Users cannot query, mutate, or access another tenant's data.",
  },
  {
    q: "Can I download and export generated deliverables?",
    a: "Yes. Every completed task creates a persistent Markdown artifact stored in the workspace repository. You can preview deliverables in-line with full formatting, copy the raw markdown, or download the document as a persistent file.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<"deliverable" | "citations" | "reviewer" | "telemetry">("deliverable");

  return (
    <div className="min-h-screen bg-background text-text-primary selection:bg-accent selection:text-white">
      {/* =========================================================================
          SECTION A: NAVIGATION
          ========================================================================= */}
      <header className="border-b border-border bg-background/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent shadow-sm shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white block">AgentOS</span>
            </div>
          </Link>

          {/* Navigation Anchors */}
          <nav className="hidden md:flex items-center gap-6 text-xs text-text-secondary font-medium">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#workforce" className="hover:text-white transition-colors">
              AI Workforce
            </a>
            <a href="#autonomy" className="hover:text-white transition-colors">
              Controlled Autonomy
            </a>
            <a href="#workspace-preview" className="hover:text-white transition-colors">
              Workspace Console
            </a>
            <a href="#use-cases" className="hover:text-white transition-colors">
              Use Cases
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-semibold text-text-secondary hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-surface-elevated/40"
            >
              Sign In
            </Link>
            <Link to="/register">
              <Button size="sm" variant="primary" className="shadow-sm">
                Launch AgentOS
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* =========================================================================
          SECTION B: HERO SECTION
          ========================================================================= */}
      <section className="relative overflow-hidden pt-16 pb-14 sm:pt-24 sm:pb-20 px-4 sm:px-6 lg:px-8 border-b border-border/60">
        {/* Subtle mesh background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-0 right-10 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-xs font-semibold uppercase tracking-wider shadow-sm">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Universal AI Workforce Operating System
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.08]">
            Meet your AI workforce. <br />
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
              Turn objectives into execution.
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-text-secondary max-w-3xl mx-auto leading-relaxed">
            Submit high-order strategic goals. Six specialized autonomous agents plan, extract verified web intelligence, design technical architectures, author publication-grade deliverables, and independently certify results under controlled human approval.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" variant="primary" className="w-full sm:w-auto shadow-md text-sm font-semibold px-6">
                Launch Workspace
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto text-sm">
                Sign In to Console
              </Button>
            </Link>
          </div>

          {/* 6-Agent Sequential Visual Pipeline in Hero */}
          <div className="pt-10">
            <div className="p-4 rounded-2xl border border-border bg-surface-card/90 shadow-command backdrop-blur-sm">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-mono text-white font-semibold uppercase tracking-wider text-[11px]">
                    Standard Workforce Trajectory Pipeline
                  </span>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Deterministic State Machine
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 pt-3">
                {AGENT_WORKFORCE.map((ag) => {
                  const Icon = ag.icon;
                  return (
                    <div
                      key={ag.key}
                      className="p-3 rounded-xl bg-surface-elevated/40 border border-border flex flex-col justify-between text-left transition-all hover:border-accent/40"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-mono text-text-muted">{ag.badge}</span>
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center border ${ag.accent}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                        </div>
                        <h4 className="text-xs font-bold text-white">{ag.name}</h4>
                        <p className="text-[10px] text-accent font-medium mt-0.5 truncate">{ag.focus}</p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-border/50 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-emerald-400 font-semibold">Active</span>
                        <Check className="w-3 h-3 text-emerald-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION C: THE PROBLEM
          ========================================================================= */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60 bg-surface-card/20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-mono uppercase tracking-wider text-rose-400 font-semibold block mb-2">
              The Reality of AI Work
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              AI tools can answer questions. <br />
              <span className="text-text-secondary">Complex work requires coordination.</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              When business objectives require real market intelligence, architectural depth, and publication quality, conventional chat windows fail immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* The Old Way: Chatbots */}
            <div className="p-6 rounded-2xl border border-rose-500/20 bg-rose-500/[0.02] space-y-4">
              <div className="flex items-center gap-2.5 text-rose-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                  Fragmented Single Chatbots
                </h3>
              </div>
              <ul className="space-y-3 text-xs text-text-secondary">
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✕</span>
                  <span><strong>Single-Prompt Bottleneck:</strong> Forces one generalist model to plan, research, write, and verify simultaneously.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✕</span>
                  <span><strong>Hallucinated URLs:</strong> Invented citations and fake metrics without real domain provenance or live verification.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✕</span>
                  <span><strong>Context Drift:</strong> Multi-turn conversations forget critical constraints and drift into generic platitudes.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✕</span>
                  <span><strong>Zero Safety Boundaries:</strong> Agents mutate tools or execute external actions without operator consent.</span>
                </li>
              </ul>
            </div>

            {/* The AgentOS Way */}
            <div className="p-6 rounded-2xl border border-accent/40 bg-accent/[0.03] space-y-4 shadow-sm shadow-accent/5">
              <div className="flex items-center gap-2.5 text-accent">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                  AgentOS Coordinated Workforce
                </h3>
              </div>
              <ul className="space-y-3 text-xs text-text-secondary">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Specialized Division of Labor:</strong> Six purpose-built agents with explicit Pydantic v2 validation contracts.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Real DuckDuckGo Evidence:</strong> Live web search extracts genuine URLs, snippets, and reliability scores.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Deterministic State Machine:</strong> Clean milestone handoffs eliminate conversational loops and race conditions.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Controlled Autonomy Gates:</strong> State-altering mutations pause for explicit operator sign-off before proceeding.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION D: THE SOLUTION
          ========================================================================= */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              Architectural Foundation
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              One objective. A coordinated AI workforce.
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              AgentOS operates as an autonomous operations layer above foundation LLMs, combining deterministic workflow state machines with verified evidence gathering.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-white">Sequential Handoffs</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Structured JSON payloads move downstream from Planner to Reviewer without context loss.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                <Search className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-white">Live Web Grounding</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Direct integration with DuckDuckGo Search API to extract verifiable facts and source URLs.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-white">Controlled Autonomy</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Backend-enforced approval gates intercept sensitive actions before external execution.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-white">Independent Audit</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Terminal Reviewer agent validates structural consistency and audits deliverable completeness.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION E: HOW IT WORKS (THE 7-STEP WORKFLOW)
          ========================================================================= */}
      <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60 bg-surface-card/20">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              End-to-End Orchestration
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              From natural language to structured deliverable.
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              Every execution follows a disciplined, auditable 7-step process enforcing structural and factual integrity.
            </p>
          </div>

          <div className="relative border-l border-border/80 ml-4 sm:ml-8 pl-6 sm:pl-8 space-y-8">
            {WORKFLOW_STEPS.map((s, idx) => (
              <div key={s.step} className="relative group">
                {/* Step dot */}
                <div className="absolute -left-[31px] sm:-left-[39px] top-0 w-6 h-6 rounded-full bg-surface-card border border-accent flex items-center justify-center text-[10px] font-mono font-bold text-accent">
                  {idx + 1}
                </div>

                <div className="p-4 rounded-xl border border-border bg-surface-card space-y-1.5 transition-all group-hover:border-accent/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent font-semibold">
                      {s.agent}
                    </span>
                    <span className="text-[10px] font-mono text-text-muted">Step {s.step}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{s.title}</h4>
                  <p className="text-xs text-text-secondary leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION F: MEET THE AI WORKFORCE
          ========================================================================= */}
      <section id="workforce" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60">
        <div className="max-w-[1600px] mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              Specialized Workforce Roles
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Six Purpose-Built AI Specialists
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              No generic prompt recycling. Each agent operates with an explicit role description, bounded schema inputs, and strict output requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {AGENT_WORKFORCE.map((ag) => {
              const Icon = ag.icon;
              return (
                <div
                  key={ag.key}
                  className="p-6 rounded-2xl border border-border bg-surface-card hover:border-accent/40 transition-all flex flex-col justify-between space-y-4 shadow-surface"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${ag.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 border border-border text-text-muted">
                        {ag.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-white">{ag.name}</h3>
                      <p className="text-xs text-accent font-medium mt-0.5">{ag.role}</p>
                    </div>

                    <p className="text-xs text-text-secondary leading-relaxed">{ag.desc}</p>
                  </div>

                  <div className="pt-3 border-t border-border-subtle space-y-2 text-[11px] font-mono">
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Input Contract:</span>
                      <span className="text-text-primary block truncate">{ag.input}</span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Validated Output:</span>
                      <span className="text-text-primary block truncate">{ag.output}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION G: CONTROLLED AUTONOMY
          ========================================================================= */}
      <section id="autonomy" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60 bg-surface-card/20">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              Controlled Autonomy
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Autonomous execution. <br />
              <span className="text-text-secondary">Human control where it matters.</span>
            </h2>

            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              Unchecked AI agents with tool access are dangerous. AgentOS solves this with server-side governance gates. When an agent requests an action that alters external infrastructure, sends emails, or initiates financial transactions, the backend orchestrator immediately pauses execution in <code className="text-amber-400 font-mono text-xs bg-amber-500/10 px-1 rounded">waiting_approval</code>.
            </p>

            <ul className="space-y-2.5 text-xs text-text-secondary pt-2">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Deterministic server-side intercept (cannot be bypassed by prompt injection)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Operator audit trail with parameter inspection and decision notes</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Resume execution immediately upon authorization without state loss</span>
              </li>
            </ul>
          </div>

          {/* Interactive Simulation Card */}
          <div className="rounded-2xl border border-amber-500/40 bg-surface-card p-6 space-y-4 shadow-command">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Governance Authorization Gate
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px] font-semibold">
                EXECUTION HALTED
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <span className="text-[10px] font-mono text-text-muted uppercase block">Action Intercepted:</span>
              <h4 className="font-bold text-white text-sm">Deploy Production Docker Container Cluster</h4>
              <p className="text-text-secondary leading-relaxed">
                The Developer agent requested container provisioning to AWS ECS. This action will incur external cloud compute costs.
              </p>

              <div className="p-3 rounded-lg bg-background border border-border font-mono text-[11px] text-text-muted space-y-1">
                <div>region: "us-east-1"</div>
                <div>instance_type: "t4g.xlarge"</div>
                <div>max_budget_usd: 120.00</div>
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-3">
              <span className="text-[11px] text-text-muted">Awaiting Workspace Owner Signature</span>
              <div className="flex items-center gap-2">
                <button className="px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-hover border border-border text-xs text-text-secondary transition-colors">
                  Reject
                </button>
                <button className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-sm transition-colors">
                  Authorize Action
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION H: THE OPERATIONS WORKSPACE (INTERACTIVE PRODUCT PREVIEW)
          ========================================================================= */}
      <section id="workspace-preview" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60">
        <div className="max-w-[1600px] mx-auto space-y-8">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              Operational Command Center
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              The Real AgentOS Workspace Experience
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              Explore the exact multi-tab telemetry console used to inspect deliverables, evidence citations, reviewer audits, and live event telemetry.
            </p>
          </div>

          {/* Interactive Workspace Console Container */}
          <div className="rounded-2xl border border-border bg-surface-card shadow-command overflow-hidden">
            {/* Top Command Bar */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-surface-elevated via-surface-card to-background border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Task: AI Education Startup Market Opportunity in India
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted mt-0.5">
                    <span>Run #7f8a9b1c</span>
                    <span>•</span>
                    <span className="text-emerald-400">completed</span>
                    <span>•</span>
                    <span>14,820 tokens</span>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs Inside Console */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setActivePreviewTab("deliverable")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activePreviewTab === "deliverable"
                      ? "bg-accent text-white font-semibold shadow-sm"
                      : "bg-surface-elevated/40 text-text-secondary hover:text-white"
                  }`}
                >
                  Deliverable Dossier
                </button>
                <button
                  onClick={() => setActivePreviewTab("citations")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activePreviewTab === "citations"
                      ? "bg-accent text-white font-semibold shadow-sm"
                      : "bg-surface-elevated/40 text-text-secondary hover:text-white"
                  }`}
                >
                  Ground-Truth Citations (3)
                </button>
                <button
                  onClick={() => setActivePreviewTab("reviewer")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activePreviewTab === "reviewer"
                      ? "bg-accent text-white font-semibold shadow-sm"
                      : "bg-surface-elevated/40 text-text-secondary hover:text-white"
                  }`}
                >
                  Reviewer Audit (Sample)
                </button>
                <button
                  onClick={() => setActivePreviewTab("telemetry")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activePreviewTab === "telemetry"
                      ? "bg-accent text-white font-semibold shadow-sm"
                      : "bg-surface-elevated/40 text-text-secondary hover:text-white"
                  }`}
                >
                  Live Telemetry
                </button>
              </div>
            </div>

            {/* Console Content Body */}
            <div className="p-6">
              {activePreviewTab === "deliverable" && (
                <div className="space-y-4 font-mono text-xs text-text-primary leading-relaxed bg-background p-5 rounded-xl border border-border max-h-[460px] overflow-y-auto">
                  <div className="text-base font-bold font-sans text-white border-b border-border pb-2">
                    # Executive Brief: Strategic Market Opportunity & Architecture Framework
                  </div>
                  <p>
                    <strong>1. Executive Summary:</strong> [User-provided information] Strategic industry and technology analysis structured across 6 sequential workforce stages. Clearly separates factual findings from suggested approaches and unverified hypotheses.
                  </p>
                  <p>
                    <strong>2. Total Addressable Market (TAM):</strong> [Data unavailable — calculate as: Total target units * Expected annual contract value]. In offline mode, AgentOS supplies structured calculation formulas rather than fabricating market valuations.
                  </p>
                  <p>
                    <strong>3. Competitive Moats & Market Gaps:</strong> [Suggested approach] Autonomous multi-agent coordination with deterministic human-in-the-loop safety gates and immutable execution logs.
                  </p>
                  <p>
                    <strong>4. Architectural Specification:</strong> [Suggested approach] Modular client-server architecture with decoupled REST APIs, relational persistence, and sandboxed tool execution.
                  </p>
                </div>
              )}

              {activePreviewTab === "citations" && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-surface-elevated/40 border border-border space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                        Reliability: 0.92 (Live Web Source)
                      </span>
                      <span className="text-[10px] font-mono text-text-muted">duckduckgo_lite</span>
                    </div>
                    <h4 className="text-xs font-bold text-white">IBEF Industry Presentation & Trends</h4>
                    <p className="text-xs text-text-secondary">
                      "Live search provider retrieves authentic web URLs, source titles, and evidence excerpts."
                    </p>
                    <a href="https://www.ibef.org/industry/electric-vehicle" target="_blank" rel="noreferrer" className="text-[11px] text-accent hover:underline flex items-center gap-1 font-mono">
                      https://www.ibef.org/industry/electric-vehicle
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-elevated/40 border border-border space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-amber-400 uppercase font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                        Template — Not Live Searched
                      </span>
                      <span className="text-[10px] font-mono text-text-muted">offline_framework</span>
                    </div>
                    <h4 className="text-xs font-bold text-white">[Offline Template] Research & Verification Standards</h4>
                    <p className="text-xs text-text-secondary">
                      "When offline, AgentOS discloses that live search was not executed and provides evidence collection templates."
                    </p>
                    <a href="https://agentos.ai/docs/research-guidelines" target="_blank" rel="noreferrer" className="text-[11px] text-accent hover:underline flex items-center gap-1 font-mono">
                      https://agentos.ai/docs/research-guidelines
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

              {activePreviewTab === "reviewer" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-surface-elevated/40 border border-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-text-muted block">Independent Audit Status</span>
                      <span className="text-sm font-bold font-mono text-amber-300">Template Structure Checked</span>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase font-mono">
                      STRUCTURE VERIFIED
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-background border border-border space-y-1 text-xs">
                    <span className="text-[10px] font-mono uppercase text-text-muted block">Compliance Statement</span>
                    <p className="text-text-primary leading-relaxed">
                      Deliverable conforms to required schema structure and objective criteria. In live AI mode, assertions are audited against gathered research citations. In offline mode, outputs are transparent structural templates without fabricated claims.
                    </p>
                  </div>
                </div>
              )}

              {activePreviewTab === "telemetry" && (
                <div className="space-y-2 font-mono text-[11px] max-h-[380px] overflow-y-auto">
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-emerald-400 flex items-center justify-between">
                    <span>[2026-11-18T14:20:00Z] stage_started: planner → Milestone plan generated</span>
                    <span className="text-text-muted">tokens: 840</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-sky-400 flex items-center justify-between">
                    <span>[2026-11-18T14:20:12Z] stage_started: researcher → Live web sources parsed</span>
                    <span className="text-text-muted">tokens: 3,420</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-emerald-400 flex items-center justify-between">
                    <span>[2026-11-18T14:20:25Z] stage_started: analyst → Competitive landscape & TAM framework modeled</span>
                    <span className="text-text-muted">tokens: 2,150</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-purple-400 flex items-center justify-between">
                    <span>[2026-11-18T14:20:38Z] stage_started: developer → Relational schema & API contracts drafted</span>
                    <span className="text-text-muted">tokens: 2,980</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-amber-400 flex items-center justify-between">
                    <span>[2026-11-18T14:20:55Z] stage_started: writer → Publication deliverable dossier authored</span>
                    <span className="text-text-muted">tokens: 3,920</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-elevated/40 border border-border text-rose-400 flex items-center justify-between">
                    <span>[2026-11-18T14:21:10Z] stage_started: reviewer → Structure & compliance verified</span>
                    <span className="text-text-muted">tokens: 1,510</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION I: REAL-WORLD USE CASES
          ========================================================================= */}
      <section id="use-cases" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60 bg-surface-card/20">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              Enterprise Applications
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Built for High-Stakes Knowledge Work
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              From market research to technical system design, AgentOS automates multi-stage knowledge tasks that previously required entire teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {USE_CASES.map((uc, i) => {
              const Icon = uc.icon;
              return (
                <div
                  key={i}
                  className="p-6 rounded-2xl border border-border bg-surface-card hover:border-accent/40 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-accent font-semibold block mb-1">
                        {uc.tag}
                      </span>
                      <h3 className="text-base font-bold text-white">{uc.title}</h3>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{uc.desc}</p>
                  </div>

                  <div className="pt-3 border-t border-border-subtle text-[11px] text-text-muted">
                    <span className="font-semibold text-text-secondary block mb-0.5">Example Benchmark:</span>
                    <p className="italic">"{uc.example}"</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION J: TRANSPARENCY, INTEGRITY & SECURITY
          ========================================================================= */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold block mb-2">
              Engineering Trust
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Evidence Grounding & Provenance Auditing
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-3 leading-relaxed">
              We hold our platform to transparent engineering standards. Every claim and citation in AgentOS is traceable.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <Globe className="w-4 h-4" />
                <span>Live DuckDuckGo Search</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Direct live search queries via DuckDuckGo with authentic URLs, source snippets, and provenance tracking.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-blue-400 font-semibold">
                <Cpu className="w-4 h-4" />
                <span>Google Gemini Integration</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Integrated with Google's Gen AI SDK supporting structured Pydantic JSON validation with deterministic offline fallback mode.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-purple-400 font-semibold">
                <Building className="w-4 h-4" />
                <span>Multi-Tenant Workspace Isolation</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Strict database-level isolation. Workspaces cannot view or mutate another tenant's tasks.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Zero Mock Fallbacks in Prod</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Live mode never silently substitutes synthetic mock data for failed AI completions.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-sky-400 font-semibold">
                <Database className="w-4 h-4" />
                <span>SQLAlchemy 2.0 & Alembic</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Battle-tested database ORM compatible with PostgreSQL and SQLite for local evaluation.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface-card space-y-2">
              <div className="flex items-center gap-2 text-rose-400 font-semibold">
                <Key className="w-4 h-4" />
                <span>JWT Cryptographic Auth</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Secure password hashing (bcrypt) and cryptographic session management with role isolation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION K: FREQUENTLY ASKED QUESTIONS (ACCORDION)
          ========================================================================= */}
      <section id="faq" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-border/60 bg-surface-card/20">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center">
            <span className="text-xs font-mono uppercase tracking-wider text-accent font-semibold block mb-2">
              Architecture & Operations
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-2">
              Technical answers on how AgentOS coordinates autonomous agent workforces.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-xl border border-border bg-surface-card p-4 transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left text-xs font-bold text-white hover:text-accent transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-text-muted transition-transform duration-200 shrink-0 ml-3 ${
                        isOpen ? "rotate-180 text-accent" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 pt-3 border-t border-border-subtle text-xs text-text-secondary leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION L: FINAL CALL TO ACTION & FOOTER
          ========================================================================= */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-accent/[0.02] pointer-events-none" />
        <div className="max-w-2xl mx-auto relative z-10 space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-accent/20 border border-accent/40 flex items-center justify-center text-accent mx-auto shadow-md">
            <Sparkles className="w-6 h-6" />
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Give your next objective <br />
            a coordinated workforce.
          </h2>

          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-lg mx-auto">
            Deploy the 6-agent workforce in your dedicated workspace. Experience evidence-grounded research, deterministic planning, and verified deliverables.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" variant="primary" className="w-full sm:w-auto shadow-md text-sm font-semibold px-8">
                Get Started with AgentOS
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto text-sm px-6">
                Sign In to Console
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Modern Footer */}
      <footer className="border-t border-border py-12 px-4 sm:px-6 lg:px-8 bg-background-subtle/40 text-xs text-text-muted">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-md bg-accent/20 flex items-center justify-center text-accent text-xs font-bold">
              A
            </div>
            <span className="font-bold text-white">AgentOS</span>
            <span className="text-text-muted">— Universal AI Workforce Operating System</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] text-text-secondary">
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#workforce" className="hover:text-white transition-colors">Workforce</a>
            <a href="#autonomy" className="hover:text-white transition-colors">Controlled Autonomy</a>
            <a href="#workspace-preview" className="hover:text-white transition-colors">Console</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-white transition-colors">Register</Link>
          </div>

          <div className="text-center md:text-right text-[11px] text-text-muted font-mono">
            FastAPI • SQLAlchemy 2.0 • PostgreSQL • Google Gemini • React Vite
          </div>
        </div>
      </footer>
    </div>
  );
}
