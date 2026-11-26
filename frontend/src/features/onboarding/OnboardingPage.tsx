import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useAuth, useWorkspace } from "../../app/providers";

const AGENTS = [
  { name: "Planner", role: "Decomposes objectives into milestone stages", icon: Compass, color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
  { name: "Researcher", role: "Collects grounded facts and citation provenance", icon: Search, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  { name: "Analyst", role: "Analyzes competitive moats and TAM/SAM sizing", icon: BarChart3, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { name: "Developer", role: "Formulates systems architecture & API blueprints", icon: Code2, color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" },
  { name: "Writer", role: "Synthesizes publication-grade Markdown deliverables", icon: FileText, color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
  { name: "Reviewer", role: "Independently audits deliverable quality and evidence", icon: CheckCircle2, color: "text-teal-400 bg-teal-500/10 border-teal-500/20" },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();

  const firstName = user?.full_name?.split(" ")[0] || "Founder";

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-4 py-12 selection:bg-accent selection:text-white relative">
      <div className="w-96 h-96 rounded-full bg-accent/5 blur-3xl absolute top-1/4 -z-10 pointer-events-none" />

      <div className="max-w-2xl w-full text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-semibold uppercase tracking-wider mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          Workspace Successfully Provisioned
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
          Welcome to AgentOS, {firstName}!
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary max-w-lg mx-auto mb-10 leading-relaxed">
          Your workspace <strong className="text-white">"{currentWorkspace?.name || "Personal Workspace"}"</strong> is online. Your dedicated 6-agent workforce is standing by to execute objectives.
        </p>

        {/* Workforce Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left mb-8">
          {AGENTS.map((ag) => {
            const Icon = ag.icon;
            return (
              <div
                key={ag.name}
                className="p-3.5 rounded-xl bg-background-card border border-border flex items-start gap-3 shadow-card"
              >
                <div className={`p-2 rounded-lg border shrink-0 ${ag.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">{ag.name}</h4>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-snug">{ag.role}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Controlled Autonomy Callout */}
        <div className="p-4 rounded-xl bg-background-elevated border border-border text-left mb-10 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white tracking-tight">Controlled Autonomy Enabled</h4>
            <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
              Agents operate independently for research and synthesis, but any external or irreversible actions (financial charges, external emails, database changes) will pause and request your cryptographic authorization.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Button size="lg" variant="primary" onClick={() => navigate("/tasks/new")} className="w-full sm:w-auto">
            Create First Task
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate("/dashboard")} className="w-full sm:w-auto">
            Go to Console
          </Button>
        </div>
      </div>
    </div>
  );
}
