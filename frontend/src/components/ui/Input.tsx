import React from "react";
import { cn } from "../../lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode | React.ComponentType<{ className?: string }>;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, icon, id, ...props }, ref) => {
    const inputId = id || props.name;

    const renderIcon = () => {
      if (!icon) return null;
      if (React.isValidElement(icon)) return icon;
      if (typeof icon === "function" || typeof icon === "object") {
        const IconComp = icon as React.ComponentType<{ className?: string }>;
        return <IconComp className="w-4 h-4 text-text-muted" />;
      }
      return icon as React.ReactNode;
    };

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-text-secondary">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none flex items-center justify-center">
              {renderIcon()}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              "w-full bg-background-subtle border border-border rounded-lg px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-muted/60 transition-all duration-150 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent",
              icon && "pl-9",
              error && "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/50",
              className
            )}
            {...props}
          />
        </div>
        {hint && !error && <p className="text-[11px] text-text-muted">{hint}</p>}
        {error && <p className="text-[11px] text-rose-400 font-medium">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
