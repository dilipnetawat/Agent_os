import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Compass, ArrowRight, ShieldAlert, Home } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";

export function NotFoundPage() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center relative selection:bg-accent selection:text-white">
      <div className="w-96 h-96 rounded-full bg-accent/5 blur-3xl absolute top-1/4 -z-10 pointer-events-none" />

      <Card elevated className="max-w-md w-full p-8 flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mb-4">
          <Compass className="w-6 h-6 animate-spin" style={{ animationDuration: "12s" }} />
        </div>

        <span className="text-3xl font-extrabold text-white tracking-tight font-mono mb-1">404</span>
        <h1 className="text-base font-bold text-text-primary mb-2">Endpoint Not Found</h1>
        <p className="text-xs text-text-secondary leading-relaxed mb-4">
          The requested path <code className="text-accent bg-accent/10 px-1.5 py-0.5 rounded font-mono text-[11px]">{location.pathname}</code> does not match any operational route.
        </p>

        <div className="pt-2 w-full flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link to="/dashboard" className="w-full sm:w-auto">
            <Button size="sm" variant="primary" className="w-full">
              <Home className="w-3.5 h-3.5 mr-1.5" />
              Return to Console
            </Button>
          </Link>
          <Link to="/tasks" className="w-full sm:w-auto">
            <Button size="sm" variant="secondary" className="w-full">
              View Tasks
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
