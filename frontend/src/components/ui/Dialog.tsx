import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export interface DialogProps {
  open?: boolean;
  isOpen?: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl";
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl" | string;
  className?: string;
}

export function Dialog({
  open,
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = "xl",
  size,
  className,
}: DialogProps) {
  const isDialogOpen = open ?? isOpen ?? false;
  const effectiveSize = (size || maxWidth) as "sm" | "md" | "lg" | "xl" | "2xl" | "4xl";

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDialogOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDialogOpen, onClose]);

  if (!isDialogOpen) return null;

  const maxWidthStyles: Record<string, string> = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "4xl": "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Surface */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "dialog-title" : undefined}
        aria-describedby={description ? "dialog-description" : undefined}
        className={cn(
          "relative w-full rounded-2xl bg-background-elevated border border-border shadow-surface z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200",
          maxWidthStyles[effectiveSize] || maxWidthStyles.xl,
          className
        )}
      >
        {/* Header */}
        {(title !== undefined || onClose !== undefined) && (
          <div className="flex items-start justify-between p-6 pb-4 border-b border-border">
            <div className="space-y-1 pr-6">
              {title && (
                <h3 id="dialog-title" className="text-base font-semibold text-text-primary tracking-tight">
                  {title}
                </h3>
              )}
              {description && (
                <p id="dialog-description" className="text-xs text-text-secondary">
                  {description}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="text-text-muted hover:text-text-primary transition-colors p-1.5 rounded-lg hover:bg-white/5 focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Content Region */}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
