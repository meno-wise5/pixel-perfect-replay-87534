import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Brand } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { WelcomeView, welcomeButton } from "@/components/WelcomeView";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MenoWise AI — Your Menopause Journey, Supported" },
      { name: "description", content: "Your companion to help you through your menopause journey: perimenopause, menopause and postmenopause." },
      { property: "og:title", content: "MenoWise AI — Your Menopause Journey, Supported" },
      { property: "og:description", content: "Understand your body, manage your symptoms and embrace every stage of life with personalised guidance and support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { session, authReady } = useApp();
  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-calm"><Brand /></div>;
  if (session) return <Navigate to="/welcome" replace />;
  return <WelcomeView cta={<Link to="/auth" className={welcomeButton}>Begin Your Journey</Link>} />;
}
