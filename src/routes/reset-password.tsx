import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password · MenoWise AI" },
      { name: "description", content: "Set a new password for your private MenoWise AI account." },
      { property: "og:title", content: "Reset password · MenoWise AI" },
      { property: "og:description", content: "Set a new password for your private MenoWise AI account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { updatePassword } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    setRecovery(params.get("type") === "recovery");
    setReady(true);
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 6) return setError("Your new password must be at least 6 characters.");
    setLoading(true);
    setError(null);
    try {
      await updatePassword(password);
      toast.success("Your password has been updated");
      await navigate({ to: "/dashboard", replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your password could not be updated.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-tone-dashboard px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-soft md:p-10">
        <Brand />
        <h1 className="mt-8 text-3xl font-semibold">Choose a new password</h1>
        {!ready ? <p className="mt-4 text-muted-foreground">Checking your reset link…</p> : !recovery ? (
          <div className="mt-4 space-y-4">
            <p className="text-muted-foreground">This password reset link is invalid or incomplete. Request a new link to continue.</p>
            <Button asChild><Link to="/auth">Back to sign in</Link></Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Updating…" : "Update password"}</Button>
          </form>
        )}
      </div>
    </div>
  );
}
