import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { Disclaimer, PageHeader } from "@/components/AppShell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/_authenticated/learn")({
  head: () => ({
    meta: [
      { title: "Learn · MenoWise AI" },
      { name: "description", content: "Plain-language introductions to perimenopause, menopause and common symptoms." },
      { property: "og:title", content: "Learn · MenoWise AI" },
      { property: "og:description", content: "Plain-language introductions to perimenopause, menopause and common symptoms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Learn,
});

const COMMON: [string, string][] = [
  ["Hot flashes", "A sudden feeling of warmth, often in the face, neck or chest, that may come with flushing or sweating and pass after a few minutes."],
  ["Night sweats", "Episodes of heavy sweating during sleep, which can disturb rest and leave bedding damp."],
  ["Menstrual changes", "Periods may become irregular, lighter, heavier, closer together or further apart. Any unexpected bleeding is worth discussing with a professional."],
  ["Mood changes", "Some people notice irritability, low mood, anxiety or feeling less like themselves. These feelings are valid and support is available."],
  ["Joint and muscular pain", "Aches, stiffness or soreness in joints and muscles, sometimes more noticeable in the morning."],
];

function Learn() {
  return (
    <>
      <PageHeader tone="learn" title="Learn" subtitle="Gentle, plain-language introductions. Everyone's experience is different." />
      <div className="mb-6 flex gap-3 rounded-2xl border border-rose bg-accent px-4 py-3 text-sm">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p><strong>Placeholder content — unverified.</strong> This text has not yet been reviewed against clinical sources. Verified sources will be added before release.</p>
      </div>

      <div className="space-y-6">
        <Section title="Perimenopause">
          Perimenopause is the transition leading up to menopause, when hormone levels begin to change. It can last
          several years. Experiences vary widely — some people notice many changes, others very few.
        </Section>
        <Section title="Menopause">
          Menopause is generally defined clinically as the point when a person has not had a menstrual period for 12
          consecutive months, without another cause. If you're unsure where you are, a healthcare professional can help
          assess your situation.
        </Section>
        <section className="rounded-3xl border-l-4 border-teal bg-card p-6 shadow-soft">
          <h2 className="mb-2 text-2xl font-semibold">Common symptoms</h2>
          <p className="mb-2 text-sm text-muted-foreground">You may experience some, all or none of these.</p>
          <Accordion type="multiple">
            {COMMON.map(([t, d]) => (
              <AccordionItem key={t} value={t}>
                <AccordionTrigger>{t}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{d}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
        <section className="rounded-3xl bg-muted p-6">
          <h2 className="text-lg font-semibold">Sources</h2>
          <p className="mt-1 text-sm text-muted-foreground">No sources added yet. Source titles and links will appear here once content is verified.</p>
        </section>
        <Disclaimer />
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border-l-4 border-lavender bg-card p-6 shadow-soft">
      <h2 className="mb-2 text-2xl font-semibold">{title}</h2>
      <p className="leading-relaxed text-muted-foreground">{children}</p>
    </section>
  );
}
