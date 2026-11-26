import React from "react";
import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./providers";
import { AppLayout } from "../components/layout/AppLayout";
import { LandingPage } from "../features/landing/LandingPage";
import { LoginPage } from "../features/auth/LoginPage";
import { RegisterPage } from "../features/auth/RegisterPage";
import { OnboardingPage } from "../features/onboarding/OnboardingPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { TasksPage } from "../features/tasks/TasksPage";
import { NewTaskPage } from "../features/tasks/NewTaskPage";
import { TaskWorkspacePage } from "../features/tasks/TaskWorkspacePage";
import { AgentsPage } from "../features/agents/AgentsPage";
import { AgentDetailPage } from "../features/agents/AgentDetailPage";
import { ApprovalsPage } from "../features/approvals/ApprovalsPage";
import { ArtifactsPage } from "../features/artifacts/ArtifactsPage";
import { HistoryPage } from "../features/history/HistoryPage";
import { UsagePage } from "../features/usage/UsagePage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { HelpPage } from "../features/help/HelpPage";
import { NotFoundPage } from "../features/shared/NotFoundPage";

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/onboarding",
        element: <OnboardingPage />,
      },
      {
        element: <AppLayout />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          { path: "/tasks", element: <TasksPage /> },
          { path: "/tasks/new", element: <NewTaskPage /> },
          { path: "/tasks/:taskId", element: <TaskWorkspacePage /> },
          { path: "/agents", element: <AgentsPage /> },
          { path: "/agents/:agentId", element: <AgentDetailPage /> },
          { path: "/approvals", element: <ApprovalsPage /> },
          { path: "/artifacts", element: <ArtifactsPage /> },
          { path: "/history", element: <HistoryPage /> },
          { path: "/usage", element: <UsagePage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/help", element: <HelpPage /> },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
