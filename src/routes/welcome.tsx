import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Brand } from "@/components/AppShell";
import { WelcomeView, welcomeButton } from "@/components/WelcomeView";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/welcome")({
  head: () => ({ meta: [
    { title: "Welcome back · MenoWise AI" },
    { name: "description", content: "Your MenoWise AI welcome home: support for perimenopause, menopause and postmenopause." },
    { property: "og:title", content: "Welcome back · MenoWise AI" },
    { property: "og:description", content: "Your MenoWise AI welcome home: support for every stage of your menopause journey." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Welcome,
});

function Welcome() {
  const { session, authReady } = useApp();
  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-calm"><Brand /></div>;
  if (!session) return <Navigate to="/auth" replace />;
  return <WelcomeView cta={<Link to="/dashboard" className={welcomeButton}>Begin Your Journey</Link>} />;
}
