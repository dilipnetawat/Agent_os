import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import { User, Workspace } from "../types";
import { ToastProvider } from "../components/ui/Toast";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name: string, wsName?: string) => Promise<void>;
  logout: () => Promise<void>;
}

interface WorkspaceContextType {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  setCurrentWorkspace: (ws: Workspace | null) => void;
  refreshWorkspaces: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);

  const initAuth = async () => {
    const token = api.getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getMe();
      setUser(data.user);
      const wsList = await api.listWorkspaces();
      setWorkspaces(wsList);
      if (wsList.length > 0) {
        const found = wsList.find((w) => w.id === data.default_workspace_id) || wsList[0];
        setCurrentWorkspace(found);
      }
    } catch {
      api.setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login({ email, password: pass });
    const me = await api.getMe();
    setUser(me.user);
    const wsList = await api.listWorkspaces();
    setWorkspaces(wsList);
    const found = wsList.find((w) => w.id === res.default_workspace_id) || wsList[0];
    setCurrentWorkspace(found || null);
  };

  const register = async (email: string, pass: string, name: string, wsName?: string) => {
    const res = await api.register({ email, password: pass, full_name: name, workspace_name: wsName });
    const me = await api.getMe();
    setUser(me.user);
    const wsList = await api.listWorkspaces();
    setWorkspaces(wsList);
    const found = wsList.find((w) => w.id === res.default_workspace_id) || wsList[0];
    setCurrentWorkspace(found || null);
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
    setWorkspaces([]);
    setCurrentWorkspace(null);
  };

  const refreshWorkspaces = async () => {
    try {
      const wsList = await api.listWorkspaces();
      setWorkspaces(wsList);
      if (currentWorkspace) {
        const updated = wsList.find((w) => w.id === currentWorkspace.id);
        if (updated) setCurrentWorkspace(updated);
      }
    } catch (err) {
      console.error("Failed to refresh workspaces", err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      <WorkspaceContext.Provider value={{ workspaces, currentWorkspace, setCurrentWorkspace, refreshWorkspaces }}>
        <ToastProvider>{children}</ToastProvider>
      </WorkspaceContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AppProviders");
  return context;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within AppProviders");
  return context;
}
