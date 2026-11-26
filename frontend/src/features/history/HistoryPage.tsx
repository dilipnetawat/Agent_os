import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { History, ArrowRight, Clock, Search, Layers, CheckCircle, AlertTriangle, X } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { StatusBadge } from "../../components/ui/Badge";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { EmptyState } from "../../components/ui/EmptyState";
import { useWorkspace } from "../../app/providers";
import { api } from "../../services/api";
import { Task } from "../../types";
import { formatDate } from "../../lib/utils";

const STATUS_FILTERS = [
  { id: "", label: "All History" },
  { id: "completed", label: "Completed" },
  { id: "running", label: "In Progress" },
  { id: "failed", label: "Failed" },
  { id: "cancelled", label: "Cancelled" },
];

export function HistoryPage() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!currentWorkspace) return;
    setLoading(true);
    api
      .listTasks(currentWorkspace.id, statusFilter || undefined)
      .then((res) => setTasks(res.items || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentWorkspace, statusFilter]);

  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(q) || t.objective.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Execution History</h1>
          <p className="text-xs text-text-secondary mt-1">
            Auditable timeline of workforce runs, handoffs, reviewer checks, and deliverable outputs.
          </p>
        </div>
        <span className="text-xs text-text-muted font-mono self-start sm:self-auto">
          {tasks.length} total run records
        </span>
      </div>

      {/* Control Bar: Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                statusFilter === f.id
                  ? "bg-accent text-white shadow-sm shadow-accent/20"
                  : "bg-background-card hover:bg-background-hover border border-border text-text-secondary hover:text-text-primary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {(searchQuery || statusFilter) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("");
              }}
              className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-white px-2.5 py-1.5 rounded-lg bg-white/5 border border-border hover:bg-white/10 transition-colors shrink-0"
              title="Reset search and filters"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          <div className="w-full md:w-64 shrink-0">
            <Input
              placeholder="Search run history..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* History List */}
      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<History className="w-10 h-10 text-text-muted" />}
          title={searchQuery || statusFilter ? "No matching history found" : "No execution history"}
          description={
            searchQuery || statusFilter
              ? "Try altering your filters or search keywords to view past workforce runs."
              : "Completed and running workforce objectives will appear in this persistent timeline."
          }
          actionLabel={searchQuery || statusFilter ? "Clear Filters" : "Launch New Objective"}
          onAction={() => {
            if (searchQuery || statusFilter) {
              setSearchQuery("");
              setStatusFilter("");
            } else {
              navigate("/tasks/new");
            }
          }}
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <Link key={task.id} to={`/tasks/${task.id}`}>
              <Card
                hoverEffect
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={task.status} />
                    {task.latest_run_id && (
                      <span className="px-2 py-0.5 rounded bg-background-subtle border border-border text-[10px] font-mono text-text-muted">
                        Run #{task.latest_run_id.slice(0, 8)}
                      </span>
                    )}
                    <span className="text-[11px] text-text-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(task.created_at)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate hover:text-accent transition-colors">
                    {task.title}
                  </h3>
                  <p className="text-xs text-text-secondary line-clamp-1 leading-relaxed">
                    {task.objective}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <div className="w-8 h-8 rounded-lg bg-background-subtle border border-border flex items-center justify-center text-text-muted group-hover:text-accent transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
