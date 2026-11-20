import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Info } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";
import { SYMPTOM_GALLERY } from "@/lib/symptom-gallery";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/symptoms")({
  head: () => ({
    meta: [
      { title: "Explore Symptoms · MenoWise AI" },
      { name: "description", content: "Explore ten common menopause symptoms and log the ones you notice." },
      { property: "og:title", content: "Explore Symptoms · MenoWise AI" },
      { property: "og:description", content: "Explore ten common menopause symptoms and log the ones you notice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SymptomsGallery,
});

function SymptomsGallery() {
  return (
    <>
      <PageHeader tone="track" title="Explore Symptoms" subtitle="Hover or tap the info icon to learn more. Choose a card to log it." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SYMPTOMS.map((s) => <SymptomCard key={s} symptom={s} />)}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">General information only, not medical advice.</p>
    </>
  );
}

function SymptomCard({ symptom }: { symptom: Symptom }) {
  const g = SYMPTOM_GALLERY[symptom];
  const [open, setOpen] = useState(false);
  return (
    <div className="group relative overflow-hidden rounded-3xl bg-card shadow-soft transition duration-300 hover:-translate-y-1">
      <Link to="/track" search={{ symptom }} className="block" aria-label={`Log ${symptom}`}>
        <div className="aspect-square overflow-hidden">
          <img src={g.image} alt={g.alt} loading="lazy" width={816} height={816}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105 animate-drift" />
        </div>
        <p className="px-4 py-3 pr-12 font-semibold">{symptom}</p>
      </Link>
      <button type="button" aria-label={`About ${symptom}`} aria-expanded={open}
        onClick={() => setOpen((o) => !o)} onBlur={() => setOpen(false)}
        className="absolute bottom-2.5 right-3 rounded-full p-1.5 text-primary hover:bg-muted">
        <Info className="h-5 w-5" />
      </button>
      <p role="tooltip" className={cn(
        "pointer-events-none absolute inset-x-3 bottom-14 rounded-2xl bg-card/95 px-3 py-2 text-sm shadow-soft transition-opacity duration-300",
        open ? "opacity-100" : "opacity-0 md:group-hover:opacity-100",
      )}>{g.tip}</p>
    </div>
  );
}
