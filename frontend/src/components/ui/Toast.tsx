import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { cn } from "../../lib/utils";

export interface Toast {
  id: string;
  type: "success" | "warning" | "error" | "info";
  message: string;
  title?: string;
  duration?: number;
}

export interface ToastOptions {
  title?: string;
  description?: string;
  message?: string;
  type?: Toast["type"];
  duration?: number;
}

interface ToastContextType {
  toast: (message: string, type?: Toast["type"], duration?: number) => void;
  addToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: Toast["type"] = "info", duration = 3500) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message, duration }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const addToast = useCallback((options: ToastOptions) => {
    const id = Math.random().toString(36).substring(2, 9);
    const message = options.description || options.message || options.title || "";
    const title = options.title;
    const type = options.type || "info";
    const duration = options.duration || 3500;

    setToasts((prev) => [...prev, { id, type, message, title, duration }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />,
    info: <Info className="w-4 h-4 text-accent shrink-0" />,
  };

  const borderColors = {
    success: "border-emerald-500/30 bg-emerald-950/40 text-emerald-100",
    warning: "border-amber-500/30 bg-amber-950/40 text-amber-100",
    error: "border-rose-500/30 bg-rose-950/40 text-rose-100",
    info: "border-accent/30 bg-blue-950/40 text-blue-100",
  };

  return (
    <ToastContext.Provider value={{ toast, addToast }}>
      {children}
      {/* Toast Render Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-surface backdrop-blur-md transition-all duration-200 animate-in slide-in-from-bottom-2",
              borderColors[t.type]
            )}
          >
            {icons[t.type]}
            <div className="flex-1 text-xs min-w-0">
              {t.title && <h5 className="font-semibold text-white mb-0.5">{t.title}</h5>}
              <p className="text-text-primary leading-relaxed">{t.message}</p>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-text-muted hover:text-white transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
