import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/store";
import { isValidEmail } from "@/lib/symptoms";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in · MenoWise AI" },
      { name: "description", content: "Stay in tune with your body, wherever you are in the journey." },
      { property: "og:title", content: "MenoWise AI — your menopause wellness companion" },
      { property: "og:description", content: "Stay in tune with your body, wherever you are in the journey." },
    ],
  }),
  component: Login,
});

function Login() {
  const { session, signIn } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (session) return <Navigate to="/dashboard" />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) return setError("Please enter a valid email address, like name@example.com.");
    setError(null);
    setLoading(true);
    try {
      await signIn(email.trim());
      navigate({ to: "/dashboard" });
    } catch {
      setError("We couldn't sign you in just now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-calm px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-soft md:p-10">
        <Brand />
        <h1 className="mt-8 text-3xl font-semibold">Welcome</h1>
        <p className="mt-2 text-muted-foreground">Stay in tune with your body, wherever you are in the journey.</p>
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
            />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} {loading ? "Signing in…" : "Continue"}
          </Button>
        </form>
        <p className="mt-6 rounded-xl bg-muted px-4 py-3 text-xs text-muted-foreground">
          Demo sign-in · local only. No password, no account is created, and nothing is stored after you close this tab.
        </p>
      </div>
    </div>
  );
}
