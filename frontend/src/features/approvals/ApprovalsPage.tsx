import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useWorkspace } from "../../app/providers";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";
import { Approval } from "../../types";
import { formatDate } from "../../lib/utils";

export function ApprovalsPage() {
  const { currentWorkspace } = useWorkspace();
  const { addToast } = useToast();

  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "resolved">("pending");

  const fetchApprovals = async () => {
    if (!currentWorkspace) return;
    setLoading(true);
    try {
      const data = await api.listApprovals(currentWorkspace.id);
      setApprovals(data || []);
    } catch (err: any) {
      console.error("Error loading approvals:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [currentWorkspace]);

  const handleDecision = async (
    approvalId: string,
    decision: "approved" | "rejected"
  ) => {
    setSubmittingId(approvalId);
    try {
      await api.submitApprovalDecision(
        approvalId,
        decision,
        decision === "approved" ? "Authorized by operator via console" : "Operator rejected action"
      );
      addToast({
        title: decision === "approved" ? "Action Authorized" : "Action Rejected",
        description:
          decision === "approved"
            ? "Autonomous workforce resumed execution."
            : "Action was denied. Orchestrator notified.",
        type: decision === "approved" ? "success" : "warning",
      });
      await fetchApprovals();
    } catch (err: any) {
      addToast({
        title: "Decision Submission Failed",
        description: err.message || "Could not complete approval decision",
        type: "error",
      });
    } finally {
      setSubmittingId(null);
    }
  };

  const filteredApprovals = approvals.filter((appr) => {
    if (filterStatus === "pending") return appr.status === "pending";
    if (filterStatus === "resolved") return appr.status !== "pending";
    return true;
  });

  const pendingCount = approvals.filter((a) => a.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Controlled Autonomy Authorization
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Human-in-the-loop governance for external mutations, deployments, and sensitive tool executions.
          </p>
        </div>

        {pendingCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            {pendingCount} Action{pendingCount > 1 ? "s" : ""} Awaiting Authorization
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            Zero Pending Gates
          </span>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setFilterStatus("pending")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            filterStatus === "pending"
              ? "bg-accent text-white"
              : "bg-background-card hover:bg-background-hover text-text-secondary"
          }`}
        >
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setFilterStatus("resolved")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            filterStatus === "resolved"
              ? "bg-accent text-white"
              : "bg-background-card hover:bg-background-hover text-text-secondary"
          }`}
        >
          Resolved ({approvals.length - pendingCount})
        </button>
        <button
          onClick={() => setFilterStatus("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            filterStatus === "all"
              ? "bg-accent text-white"
              : "bg-background-card hover:bg-background-hover text-text-secondary"
          }`}
        >
          All Records ({approvals.length})
        </button>
      </div>

      {/* Approvals List */}
      {loading ? (
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredApprovals.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-10 h-10 text-emerald-400" />}
          title={
            filterStatus === "pending"
              ? "All Clear — No Pending Approvals"
              : "No Approval Records Found"
          }
          description="When an agent requests an action that alters external infrastructure, sends emails, or performs writes, it will automatically pause here for verification."
        />
      ) : (
        <div className="space-y-4">
          {filteredApprovals.map((appr) => {
            const isPending = appr.status === "pending";
            return (
              <Card
                key={appr.id}
                className={`p-6 space-y-4 transition-all ${
                  isPending
                    ? "border-amber-500/40 bg-amber-500/[0.02]"
                    : "border-border bg-background-card"
                }`}
              >
                {/* Card Top */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={appr.status} />
                    <span className="px-2 py-0.5 rounded bg-background-subtle border border-border text-[11px] font-mono text-accent uppercase">
                      {appr.action_type}
                    </span>
                    <span className="text-xs text-text-muted">Run ID: {appr.run_id.slice(0, 8)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-text-muted">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Requested {formatDate(appr.created_at)}</span>
                  </div>
                </div>

                {/* Description & Parameters */}
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-white leading-snug">{appr.description}</h3>

                  {appr.parameters && Object.keys(appr.parameters).length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-semibold text-text-muted block">
                        Action Parameters & Payload
                      </span>
                      <pre className="p-3 rounded-lg bg-black/40 border border-border font-mono text-[11px] text-text-secondary overflow-x-auto max-h-48 leading-relaxed">
                        {JSON.stringify(appr.parameters, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Decision summary if already decided */}
                  {appr.decision_reason && (
                    <div className="p-2.5 rounded-lg bg-background-subtle border border-border text-xs text-text-secondary flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-white">Decision Audit Note:</span>{" "}
                        {appr.decision_reason}
                        {appr.decided_at && (
                          <span className="text-[11px] text-text-muted block mt-0.5">
                            Decided on {formatDate(appr.decided_at)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions if pending */}
                {isPending && (
                  <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs text-amber-300 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      Execution halted until operator decision is recorded.
                    </span>

                    <div className="flex items-center gap-2.5 self-end sm:self-auto">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={submittingId === appr.id}
                        onClick={() => handleDecision(appr.id, "rejected")}
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1.5" />
                        Reject Action
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={submittingId === appr.id}
                        onClick={() => handleDecision(appr.id, "approved")}
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                        Authorize Action
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
