import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { AgentOSAssistant } from "../chat/AgentOSAssistant";

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-canvas text-text-primary antialiased selection:bg-accent selection:text-white">
      {/* Desktop & Mobile Navigation Sidebar */}
      <Sidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      {/* Main Execution Region */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <Header onToggleMobileMenu={() => setMobileOpen((prev) => !prev)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 w-full min-w-0 max-w-[1600px]">
          <Outlet />
        </main>
      </div>

      {/* Dedicated Floating AgentOS Help Assistant */}
      <AgentOSAssistant />
    </div>
  );
}
