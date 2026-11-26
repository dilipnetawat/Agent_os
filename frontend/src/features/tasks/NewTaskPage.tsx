import React, { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  Lightbulb,
  AlertCircle,
  FileCheck2,
  Compass,
  Search,
  BarChart3,
  Code2,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";
import { Card, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { useWorkspace } from "../../app/providers";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";

const PRESET_OBJECTIVES = [
  {
    title: "Research EV Adoption in India",
    objective:
      "Research the electric vehicle market in India, identifying charging infrastructure bottlenecks, fleet adoption gaps, target demographics, and commercial risks.",
  },
  {
    title: "Cybersecurity Risks in AI Agents",
    objective:
      "Analyze cybersecurity risks in autonomous AI agents, cataloging indirect prompt injection vectors, excessive tool agency, and mitigation architectures.",
  },
  {
    title: "Student Productivity App Plan",
    objective:
      "Create a full product requirements document (PRD) and 6-week technical MVP implementation plan for an offline-first student productivity app.",
  },
  {
    title: "B2B SaaS Business Proposal",
    objective:
      "Create an executive business proposal for a new B2B SaaS platform with competitive differentiation, pricing model, and multi-tenant cloud architecture.",
  },
];

const WORKFORCE_STAGES = [
  { icon: Compass, title: "1. Planner", desc: "Deconstructs goal into sequential stages" },
  { icon: Search, title: "2. Researcher", desc: "Gathers live ground-truth web sources" },
  { icon: BarChart3, title: "3. Analyst", desc: "Synthesizes market & competitive data" },
  { icon: Code2, title: "4. Developer", desc: "Architects technical systems & schemas" },
  { icon: FileText, title: "5. Writer", desc: "Authors publication-grade deliverables" },
  { icon: CheckCircle2, title: "6. Reviewer", desc: "Audits deliverable structure & compliance" },
];

export function NewTaskPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefill = searchParams.get("prefill") || "";

  const { currentWorkspace } = useWorkspace();
  const { addToast } = useToast();

  const [title, setTitle] = useState(
    prefill ? (prefill.length > 50 ? `${prefill.slice(0, 47)}...` : prefill) : ""
  );
  const [objective, setObjective] = useState(prefill || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefill) {
      setTitle(prefill.length > 50 ? `${prefill.slice(0, 47)}...` : prefill);
      setObjective(prefill);
    }
  }, [prefill]);

  const handleSubmit = async (e: React.FormEvent, executeImmediate = true) => {
    e.preventDefault();
    if (!currentWorkspace) {
      setError("Please select or create an active workspace first.");
      return;
    }
    if (!title.trim() || !objective.trim()) {
      setError("Please provide both an objective title and detailed description.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const task = await api.createTask({
        workspace_id: currentWorkspace.id,
        title: title.trim(),
        objective: objective.trim(),
      });

      if (executeImmediate) {
        await api.executeTask(task.id);
        addToast({
          title: "Workforce Activated",
          description: "Objective created and execution commenced.",
          type: "success",
        });
      } else {
        addToast({
          title: "Draft Saved",
          description: "Objective saved in draft state.",
          type: "info",
        });
      }

      navigate(`/tasks/${task.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create objective");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-text-muted">
        <Link to="/tasks" className="hover:text-text-primary transition-colors">
          Workforce Tasks
        </Link>
        <span>/</span>
        <span className="text-text-primary font-medium">New Objective</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Create Workforce Objective</h1>
        <p className="text-xs text-text-secondary mt-1">
          Specify your goal. The 6-agent workforce will plan, research, analyze, build, author, and audit the output.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Suggested Benchmarks */}
      <div className="space-y-2">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          Suggested Benchmarks
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PRESET_OBJECTIVES.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setTitle(item.title);
                setObjective(item.objective);
              }}
              className="p-3.5 text-left bg-background-card hover:bg-background-hover border border-border hover:border-accent/40 rounded-xl transition-all group"
            >
              <h4 className="text-xs font-semibold text-text-primary group-hover:text-accent truncate">
                {item.title}
              </h4>
              <p className="text-[11px] text-text-secondary line-clamp-2 mt-1 leading-snug">
                {item.objective}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <form onSubmit={(e) => handleSubmit(e, true)} className="space-y-4">
              <Input
                label="Objective Title"
                required
                placeholder="e.g. AI Education Startup Intelligence Report"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                hint="A concise, descriptive summary of the deliverable."
              />

              <Textarea
                label="Detailed Goal & Scope"
                required
                rows={6}
                placeholder="Provide context, required analysis dimensions, constraints, and target outputs..."
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                hint="Be specific about target audience, required research depth, or technical format."
              />

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={loading}
                  onClick={(e) => handleSubmit(e, false)}
                >
                  Save Draft
                </Button>
                <Button type="submit" variant="primary" size="md" loading={loading}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Launch Execution
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Sidebar Info: Orchestration Lifecycle (1 col) */}
        <div className="space-y-4">
          <Card className="p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-xs uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-accent" />
                Workforce Trajectory
              </CardTitle>
            </CardHeader>
            <div className="space-y-3 pt-1">
              {WORKFORCE_STAGES.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <div className="w-6 h-6 rounded bg-background-subtle border border-border flex items-center justify-center shrink-0 text-accent mt-0.5">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-semibold text-white block">{st.title}</span>
                      <span className="text-[11px] text-text-secondary leading-snug">{st.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 text-xs text-text-secondary space-y-1">
            <span className="font-semibold text-accent block">Controlled Autonomy Active</span>
            <p className="text-[11px] leading-relaxed">
              External writes, deployments, and destructive operations will pause execution and request human authorization.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
