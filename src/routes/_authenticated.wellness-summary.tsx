import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { listHealthRecords } from "@/lib/health-reports.functions";
import { summaryText } from "@/lib/health-reports";

const recordsQuery = queryOptions({ queryKey: ["health-records"], queryFn: () => listHealthRecords() });

export const Route = createFileRoute("/_authenticated/wellness-summary")({
  head: () => ({ meta: [{ title: "Wellness Summary · MenoWise AI" }, { name: "description", content: "Review the Wellness Summaries saved privately to your account." }, { property: "og:title", content: "Wellness Summary · MenoWise AI" }, { property: "og:description", content: "Bring your private reports and doctor summary together." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(recordsQuery),
  component: WellnessSummary,
});

export function WellnessSummary() {
  const { data } = useSuspenseQuery(recordsQuery);
  return <>
    <PageHeader title="Wellness Summary" subtitle="Bring your reports and Doctor-Visit Summary together." />
    <section className="space-y-5 border-b border-border pb-8">
      <h2 className="text-xl font-semibold">Prepare your summary</h2>
      <Button disabled>Generate Wellness Summary</Button>
    </section>
    <h2 className="mb-4 mt-8 text-xl font-semibold">Previous Wellness Summaries</h2>
    {!data.summaries.length && <p className="text-muted-foreground">No Wellness Summaries saved yet.</p>}
    {data.summaries.map(item => <article key={item.id} className="mb-4 rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">{new Date(item.created_at).toLocaleDateString()}</h3><p className="mt-3 whitespace-pre-wrap leading-relaxed">{summaryText(item.wellness_content)}</p><p className="mt-3 text-sm text-muted-foreground">For discussion with your healthcare professional; not medical advice.</p></article>)}
  </>;
}
