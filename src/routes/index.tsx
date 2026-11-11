import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Brand } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MenoWise AI" },
      { name: "description", content: "A calm, private companion for perimenopause and menopause symptom tracking." },
      { property: "og:title", content: "MenoWise AI — your menopause wellness companion" },
      { property: "og:description", content: "A calm, private companion for perimenopause and menopause symptom tracking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  const { session, authReady } = useApp();
  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-calm"><Brand /></div>;
  return <Navigate to={session ? "/dashboard" : "/auth"} replace />;
}
