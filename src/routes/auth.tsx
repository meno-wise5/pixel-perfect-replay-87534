import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/lib/store";
import { CONTEXT_TAGS, isValidEmail, type ContextTag } from "@/lib/symptoms";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account · MenoWise AI" },
      { name: "description", content: "Access your private MenoWise AI symptom and wellness records." },
      { property: "og:title", content: "Sign in · MenoWise AI" },
      { property: "og:description", content: "Access your private MenoWise AI symptom and wellness records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "sign-in" | "sign-up" | "forgot";

function AuthPage() {
  const { session, authReady, signIn, signUp, requestPasswordReset } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [lifeStage, setLifeStage] = useState<ContextTag>("Not sure");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (authReady && session) return <Navigate to="/dashboard" />;

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidEmail(email)) return setError("Please enter a valid email address, like name@example.com.");
    if (mode !== "forgot" && password.length < 6) return setError("Your password must be at least 6 characters.");
    if (mode === "sign-up" && !displayName.trim()) return setError("Please enter the name you would like us to use.");
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === "sign-in") {
        await signIn(email.trim(), password);
        await navigate({ to: "/dashboard" });
      } else if (mode === "sign-up") {
        const result = await signUp({ email: email.trim(), password, displayName: displayName.trim(), lifeStage });
        if (result.needsConfirmation) {
          setNotice("Check your email to confirm your account, then return here to sign in.");
        } else {
          await navigate({ to: "/dashboard" });
        }
      } else {
        await requestPasswordReset(email.trim());
        setNotice("If an account exists for that email, a password reset link has been sent.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't complete that request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-tone-dashboard px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-soft md:p-10">
        <Brand />
        <h1 className="mt-8 text-3xl font-semibold">{mode === "sign-up" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}</h1>
        <p className="mt-2 text-muted-foreground">Your symptoms and wellness records stay private to your account.</p>
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          {mode === "sign-up" && <>
            <div className="space-y-2">
              <Label htmlFor="display-name">Display name</Label>
              <Input id="display-name" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Where are you in your journey?</Label>
              <Select value={lifeStage} onValueChange={(value) => setLifeStage(value as ContextTag)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CONTEXT_TAGS.map((stage) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </>}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          {mode !== "forgot" && <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm">{notice}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={loading || !authReady}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "sign-up" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
          </Button>
        </form>
        <div className="mt-5 space-y-2 text-center text-sm">
          {mode === "sign-in" && <>
            <button type="button" className="block w-full text-primary" onClick={() => switchMode("forgot")}>Forgot your password?</button>
            <p className="text-muted-foreground">New here? <button type="button" className="font-medium text-primary" onClick={() => switchMode("sign-up")}>Create an account</button></p>
          </>}
          {mode === "sign-up" && <p className="text-muted-foreground">Already have an account? <button type="button" className="font-medium text-primary" onClick={() => switchMode("sign-in")}>Sign in</button></p>}
          {mode === "forgot" && <button type="button" className="text-primary" onClick={() => switchMode("sign-in")}>Back to sign in</button>}
        </div>
        <p className="mt-6 rounded-xl bg-muted px-4 py-3 text-xs text-muted-foreground">Your records are stored securely and are visible only to your signed-in account.</p>
        <Link to="/" className="mt-4 block text-center text-xs text-muted-foreground">Back to welcome</Link>
      </div>
    </div>
  );
}
