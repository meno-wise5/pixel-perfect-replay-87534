import { createFileRoute } from "@tanstack/react-router";
import { NutritionWorkspace } from "@/components/NutritionWorkspace";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/nutrition")({
  head: () => ({ meta: [
    { title: "Food & Wellness · MenoWise AI" },
    { name: "description", content: "Your Indian food preferences, daily food diary and personal hydration record." },
    { property: "og:title", content: "Food & Wellness · MenoWise AI" },
    { property: "og:description", content: "Your Indian food preferences, daily food diary and personal hydration record." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NutritionPage,
});
function NutritionPage() { const { session } = useApp(); return <NutritionWorkspace key={session?.id ?? "signed-out"} />; }