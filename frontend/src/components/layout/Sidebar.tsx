import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CheckSquare,
  Users2,
  ShieldCheck,
  FileBox,
  History,
  BarChart2,
  Settings,
  LogOut,
  ChevronDown,
  Sparkles,
  X,
  PanelLeftClose,
  PanelLeft,
  Plus,
  HelpCircle,
} from "lucide-react";
import { useAuth, useWorkspace } from "../../app/providers";
import { cn } from "../../lib/utils";
import { Tooltip } from "../ui/Tooltip";

const navigationItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Tasks", href: "/tasks", icon: CheckSquare },
  { name: "AI Workforce", href: "/agents", icon: Users2 },
  { name: "Approvals", href: "/approvals", icon: ShieldCheck },
  { name: "Artifacts", href: "/artifacts", icon: FileBox },
  { name: "Execution History", href: "/history", icon: History },
  { name: "Usage & Limits", href: "/usage", icon: BarChart2 },
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Help", href: "/help", icon: HelpCircle },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { workspaces, currentWorkspace, setCurrentWorkspace } = useWorkspace();
  const [workspaceDropdown, setWorkspaceDropdown] = useState(false);

  const handleNavClick = () => {
    if (onMobileClose) onMobileClose();
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex flex-col justify-between h-full bg-background-subtle select-none overflow-x-hidden">
        <div>
          {/* Brand Header */}
          {isCollapsed ? (
            <div className="h-16 flex items-center justify-center border-b border-border">
              <Tooltip content="Expand sidebar" position="right">
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-accent hover:bg-white/5 transition-all group relative"
                >
                  <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent shadow-sm shadow-blue-500/10 group-hover:border-accent group-hover:bg-accent/30 transition-all">
                    <Sparkles className="w-4 h-4 group-hover:hidden transition-transform" />
                    <PanelLeft className="w-4 h-4 hidden group-hover:block transition-transform" />
                  </div>
                </button>
              </Tooltip>
            </div>
          ) : (
            <div className="h-16 flex items-center justify-between px-4 border-b border-border">
              <Link to="/dashboard" onClick={handleNavClick} className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent shrink-0 shadow-sm shadow-blue-500/10">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <span className="font-bold text-sm tracking-tight text-white block">AgentOS</span>
                  <span className="text-[10px] text-accent font-semibold tracking-wider uppercase block">
                    AI Operations OS
                  </span>
                </div>
              </Link>

              {/* Desktop Collapse Toggle */}
              {!isMobile && onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Collapse sidebar"
                  className="p-1.5 rounded-md text-text-muted hover:text-white hover:bg-white/5 transition-colors hidden md:inline-flex"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              )}

              {/* Mobile Close Button */}
              {isMobile && onMobileClose && (
                <button
                  type="button"
                  onClick={onMobileClose}
                  aria-label="Close menu"
                  className="p-1 rounded text-text-muted hover:text-white hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          {/* Workspace Switcher */}
          <div className="p-3 border-b border-border-subtle relative flex justify-center">
            {!isCollapsed ? (
              <div className="relative w-full">
                <button
                  type="button"
                  onClick={() => setWorkspaceDropdown((prev) => !prev)}
                  className="w-full flex items-center justify-between p-2 rounded-lg bg-background-card border border-border hover:border-border-highlight text-left transition-colors text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted block">
                      Workspace
                    </span>
                    <span className="font-semibold text-text-primary block truncate mt-0.5">
                      {currentWorkspace?.name || "Personal Workspace"}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
                </button>

                {/* Dropdown Menu */}
                {workspaceDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setWorkspaceDropdown(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-background-elevated border border-border rounded-xl shadow-surface py-1.5 animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                        Available Workspaces
                      </div>
                      {workspaces.map((ws) => {
                        const isCurrent = ws.id === currentWorkspace?.id;
                        return (
                          <button
                            key={ws.id}
                            type="button"
                            onClick={() => {
                              setCurrentWorkspace(ws);
                              setWorkspaceDropdown(false);
                            }}
                            className={cn(
                              "w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors",
                              isCurrent
                                ? "bg-accent/15 text-accent font-semibold"
                                : "text-text-secondary hover:text-text-primary hover:bg-white/5"
                            )}
                          >
                            <span className="truncate">{ws.name}</span>
                            {isCurrent && <span className="text-[10px] text-accent">Active</span>}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Tooltip content={currentWorkspace?.name || "Workspace"} position="right" className="w-full flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    if (onToggleCollapse) onToggleCollapse();
                  }}
                  aria-label={`Workspace: ${currentWorkspace?.name || "Personal Workspace"}`}
                  className="w-10 h-10 rounded-lg bg-background-card border border-border hover:border-border-highlight flex items-center justify-center text-accent text-xs font-bold transition-colors"
                >
                  {currentWorkspace?.name?.charAt(0) || "W"}
                </button>
              </Tooltip>
            )}
          </div>

          {/* Primary Quick CTA */}
          <div className="p-3 pb-1 flex justify-center">
            {!isCollapsed ? (
              <Link to="/tasks/new" onClick={handleNavClick} className="w-full">
                <div className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold shadow-sm shadow-blue-500/20 transition-all border border-blue-400/30">
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Objective</span>
                </div>
              </Link>
            ) : (
              <Tooltip content="New Objective" position="right" className="w-full flex justify-center">
                <Link
                  to="/tasks/new"
                  onClick={handleNavClick}
                  aria-label="New Objective"
                  className="w-10 h-10 rounded-lg bg-accent hover:bg-accent-hover text-white flex items-center justify-center shadow-sm shadow-blue-500/20 transition-all border border-blue-400/30"
                >
                  <Plus className="w-4 h-4" />
                </Link>
              </Tooltip>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="p-3 space-y-1 flex flex-col items-center">
            {navigationItems.map((item) => {
              const isActive = location.pathname.startsWith(item.href);
              const Icon = item.icon;

              const linkElement = (
                <Link
                  to={item.href}
                  onClick={handleNavClick}
                  aria-label={item.name}
                  className={cn(
                    "flex items-center rounded-lg text-xs font-medium transition-all duration-150 relative",
                    isCollapsed
                      ? "w-10 h-10 justify-center"
                      : "w-full gap-3 px-3 py-2",
                    isActive
                      ? "bg-accent/15 text-accent font-semibold border border-accent/30 shadow-sm"
                      : "text-text-secondary hover:text-text-primary hover:bg-white/5 border border-transparent"
                  )}
                >
                  {isActive && (
                    <span
                      className={cn(
                        "absolute left-0 rounded-r bg-accent",
                        isCollapsed ? "top-2 bottom-2 w-1" : "top-1.5 bottom-1.5 w-1"
                      )}
                    />
                  )}
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-accent" : "text-text-muted")} />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );

              return isCollapsed ? (
                <Tooltip key={item.name} content={item.name} position="right" className="w-full flex justify-center">
                  {linkElement}
                </Tooltip>
              ) : (
                <React.Fragment key={item.name}>{linkElement}</React.Fragment>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Engine Status Footer */}
        <div className="p-3 border-t border-border">
          {!isCollapsed ? (
            <div className="space-y-3">
              {/* Engine Status */}
              <div className="px-2 py-1.5 rounded-lg bg-background-card border border-border flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-text-muted">Engine Status</span>
                </div>
                <span className="font-mono text-emerald-400 font-semibold text-[10px]">Operational</span>
              </div>

              {/* User Account Menu */}
              <div className="flex items-center justify-between px-1">
                <div className="truncate pr-2">
                  <p className="text-xs font-semibold text-text-primary truncate">{user?.full_name}</p>
                  <p className="text-[11px] text-text-muted truncate font-mono">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="p-1.5 text-text-muted hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Tooltip content="Engine Status: Operational" position="right" className="w-full flex justify-center">
                <div className="w-10 h-7 rounded-lg bg-background-card border border-border flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
              </Tooltip>
              <Tooltip content={`Sign out (${user?.email || user?.full_name || ""})`} position="right" className="w-full flex justify-center">
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  className="w-10 h-10 rounded-lg hover:bg-rose-500/10 text-text-muted hover:text-rose-400 flex items-center justify-center transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={cn(
          "hidden md:flex border-r border-border bg-background-subtle flex-col shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-in-out z-30 overflow-x-hidden",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden animate-in fade-in duration-150"
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Menu */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 w-72 bg-background-subtle border-r border-border transform transition-transform duration-200 ease-in-out md:hidden shadow-surface",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent(true)}
      </aside>
    </>
  );
}
