import React from "react";
import { FolderOpen } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../../lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode | React.ComponentType<any>;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  className,
}: EmptyStateProps) {
  const renderIcon = () => {
    if (!icon) return <FolderOpen className="w-8 h-8 text-accent" />;
    if (React.isValidElement(icon)) return icon;
    if (typeof icon === "function" || typeof icon === "object") {
      const IconComp = icon as React.ComponentType<any>;
      return <IconComp className="w-8 h-8 text-accent" />;
    }
    return icon as React.ReactNode;
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-10 text-center border border-dashed border-border/80 rounded-2xl bg-background-subtle/30 my-4",
        className
      )}
    >
      <div className="p-3.5 bg-background-elevated border border-border rounded-xl mb-3.5 shadow-sm text-accent">
        {renderIcon()}
      </div>
      <h3 className="text-sm font-semibold text-text-primary tracking-tight mb-1.5">{title}</h3>
      <p className="text-xs text-text-secondary max-w-sm mb-5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
