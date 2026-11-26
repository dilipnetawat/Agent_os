import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, Menu, ChevronRight, Activity } from "lucide-react";
import { Button } from "../ui/Button";
import { useWorkspace } from "../../app/providers";

interface HeaderProps {
  onToggleMobileMenu?: () => void;
}

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Overview",
  tasks: "Workforce Tasks",
  agents: "AI Workforce",
  approvals: "Approvals",
  artifacts: "Artifacts & Reports",
  history: "Execution History",
  usage: "Usage & Quotas",
  settings: "Settings",
  help: "Help & Architecture",
};

export function Header({ onToggleMobileMenu }: HeaderProps) {
  const { currentWorkspace } = useWorkspace();
  const location = useLocation();

  const pathSegments = location.pathname.split("/").filter(Boolean);
  const currentSection = pathSegments[0] || "dashboard";
  const sectionLabel = ROUTE_LABELS[currentSection] || currentSection;

  return (
    <header className="h-16 border-b border-border bg-background/90 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
      {/* Left side: Mobile Toggle & Context Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="p-1.5 rounded-lg text-text-secondary hover:text-white hover:bg-white/5 md:hidden transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 text-xs truncate">
          <span className="font-semibold text-text-secondary truncate hidden sm:inline">
            {currentWorkspace?.name || "Personal Workspace"}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 hidden sm:inline" />
          <h1 className="text-sm font-bold text-text-primary tracking-tight truncate capitalize">
            {sectionLabel}
          </h1>
        </div>
      </div>

      {/* Right side: Operational Indicators & Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-elevated border border-border text-[11px] text-text-muted font-mono">
          <Activity className="w-3.5 h-3.5 text-accent animate-pulse" />
          <span>Pipeline Ready</span>
        </div>

        <Link to="/tasks/new">
          <Button size="sm" variant="primary" className="shadow-sm font-semibold">
            <Plus className="w-3.5 h-3.5 mr-1" />
            <span className="hidden sm:inline">New Objective</span>
            <span className="sm:hidden">New</span>
          </Button>
        </Link>
      </div>
    </header>
  );
}
