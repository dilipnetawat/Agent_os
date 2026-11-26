import React, { useState } from "react";
import {
  Settings,
  User,
  Building,
  Shield,
  CheckCircle,
  Plus,
  Key,
  LogOut,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { Dialog } from "../../components/ui/Dialog";
import { useAuth, useWorkspace } from "../../app/providers";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/api";

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const { addToast } = useToast();

  const [workspaceName, setWorkspaceName] = useState(currentWorkspace?.name || "");
  const [saved, setSaved] = useState(false);

  // Create Workspace Dialog
  const [showCreateWs, setShowCreateWs] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [creatingWs, setCreatingWs] = useState(false);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreatingWs(true);
    try {
      await api.createWorkspace(newWsName.trim());
      addToast({
        title: "Workspace Created",
        description: `Workspace "${newWsName}" has been provisioned.`,
        type: "success",
      });
      await refreshWorkspaces();
      setShowCreateWs(false);
      setNewWsName("");
    } catch (err: any) {
      addToast({
        title: "Creation Failed",
        description: err.message || "Failed to create workspace",
        type: "error",
      });
    } finally {
      setCreatingWs(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Settings & Configuration
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Manage your personal profile, active workspace settings, and governance parameters.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Profile */}
        <Card className="p-6 space-y-4">
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-accent" />
              Operator Profile
            </CardTitle>
            <CardDescription className="text-xs">
              Authenticated user credentials & identity
            </CardDescription>
          </CardHeader>

          <div className="flex items-center gap-4 pb-2">
            <div className="w-12 h-12 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-sm font-bold text-accent">
              {user?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>
            <div>
              <span className="text-sm font-bold text-white block">{user?.full_name}</span>
              <span className="text-xs text-text-secondary">{user?.email}</span>
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-semibold text-emerald-400">
                Active & Verified
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border">
            <Input label="Full Name" readOnly value={user?.full_name || ""} />
            <Input label="Email Address" readOnly value={user?.email || ""} />
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                User ID
              </label>
              <div className="p-2.5 rounded bg-black/30 border border-border font-mono text-[11px] text-text-muted">
                {user?.id}
              </div>
            </div>
          </div>
        </Card>

        {/* Active Workspace */}
        <Card className="p-6 space-y-4">
          <CardHeader className="p-0 pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-400" />
                Active Workspace
              </CardTitle>
              <CardDescription className="text-xs">
                Current isolated tenant namespace
              </CardDescription>
            </div>
            <Button size="xs" variant="secondary" onClick={() => setShowCreateWs(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Workspace
            </Button>
          </CardHeader>

          <div className="space-y-3 pt-2">
            <Input label="Workspace Name" readOnly value={currentWorkspace?.name || ""} />
            <Input label="Workspace Slug" readOnly value={currentWorkspace?.slug || ""} />
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Workspace ID
              </label>
              <div className="p-2.5 rounded bg-black/30 border border-border font-mono text-[11px] text-text-muted">
                {currentWorkspace?.id}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-background-subtle border border-border text-xs text-text-secondary flex items-start gap-2">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <span className="text-[11px] leading-relaxed">
              Workspaces enforce total strict isolation. Tasks, artifacts, and token metrics are strictly scoped to the active workspace.
            </span>
          </div>
        </Card>
      </div>

      {/* Controlled Autonomy Governance & Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              Controlled Autonomy Policy
            </CardTitle>
            <CardDescription className="text-xs">
              Autonomous execution safety boundaries
            </CardDescription>
          </CardHeader>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-background-subtle border border-border flex items-center justify-between">
              <div>
                <span className="font-semibold text-white block">Human-in-the-Loop Gating</span>
                <span className="text-[11px] text-text-muted">
                  External tool mutations pause for manual authorization
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold text-[10px]">
                Enforced
              </span>
            </div>

            <div className="p-3 rounded-lg bg-background-subtle border border-border flex items-center justify-between">
              <div>
                <span className="font-semibold text-white block">Independent Quality Audit</span>
                <span className="text-[11px] text-text-muted">
                  Reviewer agent verifies schema and claims before delivery
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold text-[10px]">
                Enforced
              </span>
            </div>
          </div>
        </Card>

        {/* Security & Session */}
        <Card className="p-6 space-y-4 flex flex-col justify-between">
          <div>
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-purple-400" />
                Session & Security
              </CardTitle>
              <CardDescription className="text-xs">
                Authentication state and session control
              </CardDescription>
            </CardHeader>

            <div className="space-y-3 pt-2 text-xs">
              <div className="p-3 rounded-lg bg-background-subtle border border-border flex items-center justify-between">
                <div>
                  <span className="font-semibold text-white block">Bearer Session Token</span>
                  <span className="text-[11px] text-text-muted">
                    Stored in secure localStorage with auto-refresh
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-accent/10 text-accent font-semibold text-[10px]">
                  Valid
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end">
            <Button size="sm" variant="danger" onClick={logout}>
              <LogOut className="w-3.5 h-3.5 mr-1.5" />
              Sign Out of AgentOS
            </Button>
          </div>
        </Card>
      </div>

      {/* Create Workspace Dialog */}
      <Dialog
        isOpen={showCreateWs}
        onClose={() => setShowCreateWs(false)}
        title="Provision New Workspace"
        description="Create an isolated tenant namespace for separate workforce objectives."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <Input
            label="Workspace Name"
            required
            placeholder="e.g. Enterprise Research Labs"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowCreateWs(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={creatingWs}>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Create Workspace
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
