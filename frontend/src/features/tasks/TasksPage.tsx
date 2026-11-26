import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, CheckSquare, ArrowRight, Filter, Search, Clock, Cpu, X } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useWorkspace } from "../../app/providers";
import { api } from "../../services/api";
import { Task } from "../../types";
import { formatDate } from "../../lib/utils";

const STATUS_FILTERS = [
  { id: "", label: "All Tasks" },
  { id: "running", label: "Running" },
  { id: "completed", label: "Completed" },
  { id: "draft", label: "Drafts" },
  { id: "failed", label: "Failed" },
  { id: "cancelled", label: "Cancelled" },
];

export function TasksPage() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    if (!currentWorkspace) return;
    const fetchTasks = async () => {
      setLoading(true);
      try {
        const res = await api.listTasks(currentWorkspace.id, statusFilter || undefined);
        setTasks(res.items || []);
      } catch (err) {
        console.error("Error loading tasks:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, [currentWorkspace, statusFilter]);

  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(q) || t.objective.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Workforce Tasks</h1>
          <p className="text-xs text-text-secondary mt-1">
            Objectives coordinated across your autonomous 6-agent workforce.
          </p>
        </div>
        <Link to="/tasks/new">
          <Button size="md" variant="primary">
            <Plus className="w-4 h-4 mr-2" />
            New Objective
          </Button>
        </Link>
      </div>

      {/* Control Bar: Search and Status Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                statusFilter === st.id
                  ? "bg-accent text-white shadow-sm shadow-accent/20"
                  : "bg-background-card hover:bg-background-hover border border-border text-text-secondary hover:text-text-primary"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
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
              placeholder="Search objectives..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title={searchQuery || statusFilter ? "No matching objectives found" : "No workforce tasks created yet"}
          description={
            searchQuery || statusFilter
              ? "Try clearing your filters or search keywords to view all workforce objectives."
              : "Launch an autonomous workforce to plan, research, and author strategic deliverables."
          }
          actionLabel={searchQuery || statusFilter ? "Clear Filters" : "Create First Objective"}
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
                    <span className="text-[11px] text-text-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(task.created_at)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate hover:text-accent transition-colors">
                    {task.title}
                  </h3>
                  <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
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
