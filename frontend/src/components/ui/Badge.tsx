import React from "react";
import { cn } from "../../lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "danger" | "info" | "neutral" | "review";
  size?: "sm" | "md";
  dot?: boolean;
}

export function Badge({ className, variant = "default", size = "sm", dot = false, children, ...props }: BadgeProps) {
  const variantStyles = {
    default: "bg-accent/15 text-accent border border-accent/30",
    success: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    danger: "bg-rose-500/15 text-rose-400 border border-rose-500/30",
    info: "bg-sky-500/15 text-sky-400 border border-sky-500/30",
    neutral: "bg-white/5 text-text-secondary border border-border",
    review: "bg-purple-500/15 text-purple-300 border border-purple-500/30",
  };

  const dotColors = {
    default: "bg-accent",
    success: "bg-emerald-400",
    warning: "bg-amber-400 animate-pulse",
    danger: "bg-rose-400",
    info: "bg-sky-400 animate-pulse",
    neutral: "bg-text-muted",
    review: "bg-purple-400 animate-pulse",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[10px] tracking-wider uppercase font-semibold",
    md: "px-2.5 py-1 text-xs font-medium",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-mono",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColors[variant])} />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case "completed":
    case "approved":
      return (
        <Badge variant="success" dot>
          {status}
        </Badge>
      );
    case "running":
    case "planning":
      return (
        <Badge variant="info" dot>
          {status}
        </Badge>
      );
    case "waiting_approval":
    case "pending":
      return (
        <Badge variant="warning" dot>
          {status.replace("_", " ")}
        </Badge>
      );
    case "reviewing":
      return (
        <Badge variant="review" dot>
          {status}
        </Badge>
      );
    case "failed":
    case "rejected":
      return (
        <Badge variant="danger" dot>
          {status}
        </Badge>
      );
    case "cancelled":
    case "draft":
    default:
      return (
        <Badge variant="neutral" dot>
          {status}
        </Badge>
      );
  }
}
