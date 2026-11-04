import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, MessageCircleHeart, Plus } from "lucide-react";
import { Disclaimer, PageHeader } from "@/components/AppShell";
import { TrendsPanel } from "@/components/TrendsPanel";
import { DeliveryStatus } from "@/components/DeliveryStatus";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sortedEntries, useApp } from "@/lib/store";
import { formatDate, SYMPTOMS } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · MenoWise AI" },
      { name: "description", content: "Your personal space to track symptoms and explore reliable information." },
      { property: "og:title", content: "Dashboard · MenoWise AI" },
      { property: "og:description", content: "Your personal space to track symptoms and explore reliable information." },
    ],
  }),
  component: Dashboard,
});

export function Card({ title, badge, children, className = "" }: { title: string; badge?: string | undefined; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}>
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        {badge && <Badge variant="secondary">{badge}</Badge>}
      </div>
      {children}
    </section>
  );
}

function Dashboard() {
  const { session, entries } = useApp();
  const navigate = useNavigate();
  const recent = sortedEntries(entries).slice(0, 4);
  const hasSample = entries.some((e) => e.sample);

  return (
    <>
      <p className="mb-2 text-sm font-semibold text-primary">Hello, {session?.displayName} 🌿</p>
      <PageHeader
        title="Welcome to MenoWise AI"
        subtitle="Your personal space to track symptoms and explore reliable information."
        action={<Button size="lg" onClick={() => navigate({ to: "/track" })}><Plus className="h-4 w-4" /> Add Symptom</Button>}
      />
      <Disclaimer className="mb-6" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Quick Symptom Check-in">
          <p className="mb-4 text-sm text-muted-foreground">What would you like to note today? Everyone's experience is different — log only what applies to you.</p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((s) => (
              <Link key={s} to="/track" search={{ symptom: s }} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary">{s}</Link>
            ))}
          </div>
        </Card>

        <Card title="My Recent Symptoms" badge={hasSample ? "Includes sample data" : undefined}>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No records available yet. Add your first symptom to get started.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{e.symptom}</p>
                    <p className="text-muted-foreground">{formatDate(e.date)}</p>
                    <DeliveryStatus entry={e} />
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{e.severity}/10</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/history" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">View history <ArrowRight className="h-4 w-4" /></Link>
        </Card>

        <Card title="Symptom Trends" className="lg:col-span-2">
          <TrendsPanel entries={entries} />
        </Card>

        <Card title="Learn About Menopause">
          <p className="mb-4 text-sm text-muted-foreground">Plain-language guides to perimenopause, menopause and common symptoms.</p>
          <Button variant="outline" onClick={() => navigate({ to: "/learn" })}><BookOpen className="h-4 w-4" /> Explore guides</Button>
        </Card>

        <Card title="Ask MenoWise AI" badge="Demo">
          <p className="mb-4 text-sm text-muted-foreground">Try a few preset questions. Answers are general information, never a diagnosis.</p>
          <Button variant="outline" onClick={() => navigate({ to: "/assistant" })}><MessageCircleHeart className="h-4 w-4" /> Open assistant</Button>
        </Card>
      </div>
    </>
  );
}
