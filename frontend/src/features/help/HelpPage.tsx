import React from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  Shield,
  Layers,
  ArrowRight,
  BookOpen,
  Cpu,
  Bot,
  Sparkles,
  Download,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

const WORKFORCE_ROLES = [
  {
    role: "Chief Planner",
    icon: Compass,
    color: "text-blue-400",
    desc: "Deconstructs the operator objective into structured execution phases, assigns sub-goals, and validates step dependencies.",
  },
  {
    role: "Intelligence Researcher",
    icon: Search,
    color: "text-sky-400",
    desc: "Executes real-time DuckDuckGo web searches, extracts authoritative citations, evaluates domain reliability, and provides ground-truth snippets.",
  },
  {
    role: "Data Analyst",
    icon: BarChart3,
    color: "text-emerald-400",
    desc: "Synthesizes competitive matrices, financial estimates, market gap analyses, and numeric models from research evidence.",
  },
  {
    role: "Systems Engineer",
    icon: Code2,
    color: "text-purple-400",
    desc: "Architects software schemas, data structures, deployment workflows, and technical implementation blueprints.",
  },
  {
    role: "Executive Author",
    icon: FileText,
    color: "text-amber-400",
    desc: "Synthesizes multi-stage intelligence into publication-grade executive briefs, reports, and strategic deliverables.",
  },
  {
    role: "Independent Auditor",
    icon: CheckCircle2,
    color: "text-rose-400",
    desc: "Executes terminal verification: validates deliverable structure, checks schema compliance, and audits claims.",
  },
];

const COMPREHENSIVE_FAQS = [
  {
    category: "General & Fundamentals",
    items: [
      {
        q: "What is AgentOS?",
        a: "AgentOS is an autonomous AI workforce operating system. Unlike a standard single-turn chatbot, AgentOS coordinates a specialized team of 6 autonomous agents (Planner, Researcher, Analyst, Engineer, Author, and Auditor) that work sequentially to produce complete, audited deliverables.",
      },
      {
        q: "What is the difference between a chatbot and AgentOS?",
        a: "A chatbot responds to questions with quick conversational replies. AgentOS is an execution engine: when you assign an objective, an orchestrated pipeline of 6 agents conducts live research, structures analytical matrices, authors professional deliverables, and audits claims for factual accuracy.",
      },
      {
        q: "How does the workflow work step-by-step?",
        a: "1. Planning: The Chief Planner decomposes your objective.\n2. Research: The Researcher gathers live web citations.\n3. Analysis: The Analyst builds market comparisons.\n4. Engineering: The Systems Engineer structures schemas.\n5. Authoring: The Author writes the comprehensive deliverable.\n6. Audit: The Auditor audits structure & compliance and generates the download artifact.",
      },
    ],
  },
  {
    category: "Creating Tasks & Viewing Results",
    items: [
      {
        q: "How do I create a new task?",
        a: "From the Dashboard or Tasks page, click 'Create Objective'. Enter a clear objective (e.g. 'Research autonomous EV delivery drone market') and click 'Deploy 6-Agent Workforce'. Do not use simple greetings like 'Hi' as task objectives—use the Assistant for questions.",
      },
      {
        q: "Where do I see my results and deliverables?",
        a: "Once execution completes, your final document is displayed prominently at the top of the Task Workspace under 'Final Deliverable & Results'. You can also access past deliverables anytime from the 'Artifacts' tab in the left sidebar or the Dashboard's Recent Deliverables list.",
      },
      {
        q: "How do I download or copy my deliverable?",
        a: "On the Task Workspace page, use the 'Download .md' button in the deliverable banner to download the complete Markdown report, or click 'Copy Markdown' to copy the text directly to your clipboard.",
      },
    ],
  },
  {
    category: "Approvals & Autonomy",
    items: [
      {
        q: "Why is my task in 'Pending Approval' status?",
        a: "Under Controlled Autonomy, sensitive operations (such as external mutations, database writes, or deployment actions) pause the workflow. An operator must review the pending action card and click 'Approve Action' or 'Reject Action' before the workforce can resume.",
      },
      {
        q: "What is Controlled Autonomy?",
        a: "Controlled Autonomy is an architectural safety guarantee. AI agents have high autonomy for research, analysis, and drafting, but critical real-world side effects are intercepted and require explicit human operator confirmation.",
      },
      {
        q: "How can I cancel a running task?",
        a: "In the Task Workspace, click the 'Cancel Task' button located in the top-right header actions. This immediately halts agent orchestration and transitions the task to cancelled state.",
      },
    ],
  },
  {
    category: "AI Providers & Offline Mode",
    items: [
      {
        q: "Does AgentOS use Google Gemini?",
        a: "Yes. When configured, AgentOS uses Google Gemini (gemini-2.5-pro / gemini-2.5-flash) to power all agent reasoning, web synthesis, and deliverable authoring.",
      },
      {
        q: "Why does AgentOS say 'Running in Offline Deterministic Mode'?",
        a: "If no GEMINI_API_KEY is configured in backend/.env, AgentOS safely falls back to offline deterministic mode. It dynamically extracts your topic and generates clean structured templates so you can test workflows without incurring API costs. It never pretends to be live AI when keys are absent.",
      },
      {
        q: "How do I connect my Gemini API key?",
        a: "1. Obtain an API key from Google AI Studio (aistudio.google.com).\n2. Open `backend/.env` in the AgentOS directory.\n3. Add `GEMINI_API_KEY=your_key_here` and set `AI_PROVIDER=gemini`.\n4. Restart the backend server. AgentOS will automatically switch to live LLM generation.",
      },
    ],
  },
];

export function HelpPage() {
  return (
    <div className="max-w-5xl space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Help & Knowledge Center</h1>
        <p className="text-xs text-text-secondary mt-1">
          Complete operational reference and frequently asked questions for the AgentOS Autonomous Workforce.
        </p>
      </div>

      {/* Assistant Promo Banner */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-accent/15 via-background-card to-background-card border border-accent/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold bg-accent/20 text-accent border border-accent/40">
              <Bot className="w-3 h-3" />
              AgentOS Assistant Available
            </span>
          </div>
          <h2 className="text-sm font-bold text-white">Have a specific question about AgentOS?</h2>
          <p className="text-xs text-text-secondary max-w-xl">
            Click the floating blue chat bubble in the bottom-right corner of your screen anytime to ask questions about features, agents, results, or API setup.
          </p>
        </div>
        <Link to="/tasks/new" className="shrink-0">
          <Button size="md" variant="primary">
            Create Objective
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
      </div>

      {/* 6-Agent Workforce Specification */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-4 h-4 text-accent" />
            Six-Agent Workforce Specialization
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Every task is executed through strict sequential handoffs with contract schema validation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKFORCE_ROLES.map((role, idx) => {
            const Icon = role.icon;
            return (
              <Card key={idx} className="p-4 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/5 border border-border flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${role.color}`} />
                  </div>
                  <h3 className="text-xs font-bold text-white">{role.role}</h3>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed pl-10">
                  {role.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Architectural Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent mb-2">
            <Shield className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-white">Controlled Autonomy</h3>
          <p className="text-xs text-text-secondary leading-relaxed">
            Sensitive actions require explicit human authorization via cryptographic approval gates before resuming execution.
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-2">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-white">Independent Audit</h3>
          <p className="text-xs text-text-secondary leading-relaxed">
            Terminal stage outputs are audited by the Reviewer agent to verify structural completeness and schema compliance.
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-2">
            <Cpu className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-white">Deliverable Generation</h3>
          <p className="text-xs text-text-secondary leading-relaxed">
            Outputs are compiled into publication-grade Markdown artifacts with ground-truth citations, download options, and clipboard export.
          </p>
        </Card>
      </div>

      {/* Comprehensive Frequently Asked Questions */}
      <div className="space-y-6">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-accent" />
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Verified answers about AgentOS operations, workforce roles, and output management.
          </p>
        </div>

        <div className="space-y-6">
          {COMPREHENSIVE_FAQS.map((category, catIdx) => (
            <div key={catIdx} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-accent border-b border-border pb-1">
                {category.category}
              </h3>
              <div className="space-y-3">
                {category.items.map((faq, itemIdx) => (
                  <Card key={itemIdx} className="p-4 space-y-1.5">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <HelpCircle className="w-3.5 h-3.5 text-accent shrink-0" />
                      {faq.q}
                    </h4>
                    <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line pl-5">
                      {faq.a}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
