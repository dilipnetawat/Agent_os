import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, AlertCircle, Lock, Mail, User, Building, Check } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../app/providers";

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oauthConfig, setOauthConfig] = useState<{ status: string; auth_url?: string } | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/google")
      .then((res) => res.json())
      .then((data) => setOauthConfig(data))
      .catch(() => setOauthConfig(null));
  }, []);

  const hasLength = password.length >= 8;
  const hasMixed = /[A-Z]/.test(password) && /[0-9]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasLength) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      await register(email, password, fullName, workspaceName || undefined);
      navigate("/onboarding");
    } catch (err: any) {
      setError(err.message || "Failed to create account. Please check your information.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-4 py-12 selection:bg-accent selection:text-white relative">
      <div className="w-96 h-96 rounded-full bg-accent/5 blur-3xl absolute top-1/4 -z-10 pointer-events-none" />

      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center justify-center gap-2 mb-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center text-accent shadow-sm shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl text-white tracking-tight">AgentOS</span>
          </Link>
          <span className="text-[11px] font-mono text-text-muted uppercase tracking-wider">
            Workspace Provisioning
          </span>
        </div>

        <Card elevated className="p-7 sm:p-8">
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold text-white tracking-tight mb-1">Create your workspace</h2>
            <p className="text-xs text-text-secondary">Get started with your autonomous workforce</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300 animate-in fade-in duration-100">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {oauthConfig?.status === "configured" && oauthConfig.auth_url && (
            <div className="mb-5">
              <a href={oauthConfig.auth_url}>
                <Button variant="secondary" size="md" className="w-full justify-center">
                  <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  Sign up with Google
                </Button>
              </a>
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border-subtle" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-mono tracking-wider text-text-muted">
                  <span className="bg-background-elevated px-2">or work email</span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Input
              label="Full Name"
              type="text"
              required
              placeholder="e.g. Alex Chen"
              icon={<User className="w-4 h-4" />}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <Input
              label="Work Email"
              type="email"
              required
              placeholder="alex@acme.ai"
              icon={<Mail className="w-4 h-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              label="Password"
              type="password"
              required
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {/* Password strength hints */}
            <div className="space-y-1 pt-0.5 pb-1">
              <div className="flex items-center gap-2 text-[11px]">
                <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${hasLength ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-text-muted"}`}>
                  <Check className="w-2.5 h-2.5" />
                </div>
                <span className={hasLength ? "text-emerald-400" : "text-text-muted"}>At least 8 characters</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${hasMixed ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-text-muted"}`}>
                  <Check className="w-2.5 h-2.5" />
                </div>
                <span className={hasMixed ? "text-emerald-400" : "text-text-muted"}>Includes capital letter & number (recommended)</span>
              </div>
            </div>

            <Input
              label="Workspace Name (Optional)"
              type="text"
              placeholder="e.g. Acme Research Lab"
              icon={<Building className="w-4 h-4" />}
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
            />

            <Button type="submit" variant="primary" size="md" loading={loading} className="w-full mt-2">
              Create Account & Workspace
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-border-subtle text-center text-xs text-text-secondary">
            Already have an account?{" "}
            <Link to="/login" className="text-accent hover:underline font-semibold ml-1">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
