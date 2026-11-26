import React from "react";
import { cn } from "../../lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
  elevated?: boolean;
}

export function Card({ className, hoverEffect = false, elevated = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border p-5 transition-all duration-200",
        elevated ? "bg-background-elevated shadow-surface" : "bg-background-card shadow-card",
        hoverEffect &&
          "hover:border-border-highlight hover:bg-background-hover/70 hover:shadow-md hover:shadow-blue-500/5 cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col space-y-1 pb-3.5 border-b border-border-subtle", className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("text-sm font-semibold text-text-primary tracking-tight", className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-xs text-text-secondary leading-relaxed", className)} {...props}>
      {children}
    </p>
  );
}
