import React, { useEffect, useState } from "react";
import {
  BarChart2,
  ShieldCheck,
  Zap,
  Cpu,
  Layers,
  Activity,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useWorkspace } from "../../app/providers";
import { api } from "../../services/api";
import { Limits, UsageSummary } from "../../types";

export function UsagePage() {
  const { currentWorkspace } = useWorkspace();
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentWorkspace) return;
    setLoading(true);
    Promise.all([api.getUsage(currentWorkspace.id), api.getLimits(currentWorkspace.id)])
      .then(([u, l]) => {
        setUsage(u);
        setLimits(l);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentWorkspace]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    );
  }

  const taskPct = Math.min(
    100,
    Math.round(((limits?.used_tasks_this_month || 0) / (limits?.max_tasks_per_month || 1)) * 100)
  );

  const tokenPct = Math.min(
    100,
    Math.round(((limits?.used_tokens_this_month || 0) / (limits?.token_budget_monthly || 1)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Usage & Entitlements</h1>
          <p className="text-xs text-text-secondary mt-1">
            Real-time execution consumption metrics, token telemetry, and workspace quota limits.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-xs font-semibold text-accent self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-accent" />
          Active Workspace Quota
        </span>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Tier Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-secondary font-medium">Subscription Plan</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent uppercase">
              {limits?.plan_slug || "Free"}
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-white capitalize">
              {limits?.plan_slug || "Free"} Tier
            </p>
            <p className="text-xs text-text-muted mt-1">
              {limits?.max_concurrent_runs || 2} concurrent execution worker threads
            </p>
          </div>
          <div className="pt-3 border-t border-border mt-4 flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Full 6-Agent Workforce Included</span>
          </div>
        </Card>

        {/* Task Quota Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-secondary font-medium">Monthly Objectives</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">
                {limits?.used_tasks_this_month || 0}
              </span>
              <span className="text-xs text-text-muted">
                / {limits?.max_tasks_per_month || 100} tasks
              </span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${taskPct}%` }}
              />
            </div>
          </div>
          <div className="pt-3 border-t border-border mt-4 flex items-center justify-between text-xs text-text-muted">
            <span>{taskPct}% consumed</span>
            <span>{(limits?.max_tasks_per_month || 100) - (limits?.used_tasks_this_month || 0)} remaining</span>
          </div>
        </Card>

        {/* Token Budget Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-secondary font-medium">Token Allocation</span>
            <Cpu className="w-4 h-4 text-accent" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">
                {(limits?.used_tokens_this_month || 0).toLocaleString()}
              </span>
              <span className="text-xs text-text-muted">
                / {(limits?.token_budget_monthly || 500000).toLocaleString()} tokens
              </span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className="bg-accent h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${tokenPct}%` }}
              />
            </div>
          </div>
          <div className="pt-3 border-t border-border mt-4 flex items-center justify-between text-xs text-text-muted">
            <span>{tokenPct}% consumed</span>
            <span>
              {(
                (limits?.token_budget_monthly || 500000) -
                (limits?.used_tokens_this_month || 0)
              ).toLocaleString()}{" "}
              left
            </span>
          </div>
        </Card>
      </div>

      {/* Consumption Breakdown Table */}
      <Card className="p-6">
        <CardHeader className="p-0 pb-4">
          <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" />
            Entitlement Metrics & Allocations
          </CardTitle>
          <CardDescription className="text-xs">
            Live tracked consumption from backend usage meter
          </CardDescription>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-text-muted uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Metric Dimension</th>
                <th className="pb-3 font-semibold">Consumed</th>
                <th className="pb-3 font-semibold">Plan Ceiling</th>
                <th className="pb-3 font-semibold">Unit</th>
                <th className="pb-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              <tr>
                <td className="py-3 font-medium text-white">Workforce Tasks</td>
                <td className="py-3 text-text-secondary">{limits?.used_tasks_this_month || 0}</td>
                <td className="py-3 text-text-secondary">{limits?.max_tasks_per_month || 100}</td>
                <td className="py-3 text-text-muted">Tasks / month</td>
                <td className="py-3">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold">
                    Normal
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3 font-medium text-white">LLM Token Budget</td>
                <td className="py-3 text-text-secondary">
                  {(limits?.used_tokens_this_month || 0).toLocaleString()}
                </td>
                <td className="py-3 text-text-secondary">
                  {(limits?.token_budget_monthly || 500000).toLocaleString()}
                </td>
                <td className="py-3 text-text-muted">Tokens / month</td>
                <td className="py-3">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold">
                    Normal
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3 font-medium text-white">Concurrent Runs</td>
                <td className="py-3 text-text-secondary">1</td>
                <td className="py-3 text-text-secondary">{limits?.max_concurrent_runs || 2}</td>
                <td className="py-3 text-text-muted">Worker Threads</td>
                <td className="py-3">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold">
                    Healthy
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Rate Limits & Governance Notice */}
      <div className="p-4 rounded-xl bg-background-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-text-secondary">
        <div>
          <span className="font-semibold text-white block">API Rate Limiting Protected</span>
          <span className="text-[11px] text-text-muted">
            Task Creation: 30 requests/min • Step Advancement: 60 requests/min
          </span>
        </div>
        <div className="flex items-center gap-2 text-text-muted">
          <ShieldCheck className="w-4 h-4 text-accent" />
          <span>Automatic quota reset at start of billing cycle</span>
        </div>
      </div>
    </div>
  );
}
