import React from "react";
import { cn } from "../../lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "elevated";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading = false, disabled, children, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-150 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]";

    const variantStyles = {
      primary:
        "bg-accent hover:bg-accent-hover text-white shadow-sm shadow-blue-500/20 border border-blue-400/30 hover:border-blue-300/40 font-semibold",
      secondary:
        "bg-background-elevated hover:bg-background-hover text-text-primary border border-border hover:border-white/20 shadow-sm",
      outline:
        "bg-transparent border border-border hover:border-accent text-text-primary hover:bg-accent/10 hover:text-white",
      elevated:
        "bg-background-card hover:bg-background-elevated text-text-primary border border-border hover:border-border-highlight shadow-card",
      danger:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20 border border-rose-500/30",
      ghost:
        "bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/5",
    };

    const sizeStyles = {
      xs: "text-[11px] px-2 py-1 gap-1 rounded-md",
      sm: "text-xs px-3 py-1.5 gap-1.5 rounded-lg",
      md: "text-xs sm:text-sm px-4 py-2 gap-2 rounded-lg",
      lg: "text-sm sm:text-base px-5 py-2.5 gap-2.5 rounded-xl font-medium",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin -ml-0.5 mr-1.5 h-3.5 w-3.5 text-current shrink-0"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
