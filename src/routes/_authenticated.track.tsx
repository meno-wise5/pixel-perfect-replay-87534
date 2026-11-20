import { createFileRoute } from "@tanstack/react-router";
import { DailyCheckins } from "@/components/DailyCheckins";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/track")({
  validateSearch: (search: Record<string, unknown>): { symptom?: Symptom } => SYMPTOMS.includes(search["symptom"] as Symptom) ? { symptom: search["symptom"] as Symptom } : {},
  head: () => ({ meta: [
    { title: "Daily Check-ins · MenoWise AI" },
    { name: "description", content: "Capture your symptoms, journey stage, mood, sleep and energy in one daily check-in." },
    { property: "og:title", content: "Daily Check-ins · MenoWise AI" },
    { property: "og:description", content: "Capture your symptoms, journey stage, mood, sleep and energy in one daily check-in." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Track,
});

export function Track() {
  const { symptom } = Route.useSearch();
  return <DailyCheckins key={symptom} initialSymptom={symptom} />;
}
