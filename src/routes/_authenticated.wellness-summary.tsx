import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { requestWellnessSummary } from "@/lib/wellness-summary.functions";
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
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [consented, setConsented] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  async function generate() {
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id); setBusy(true); setResult(null);
    try {
      const r = await requestWellnessSummary({ data: { request_id: id, ai_consent: true } });
      if (r.ok) { setResult({ ok: true, text: r.summary }); setRequestId(null); qc.invalidateQueries({ queryKey: ["health-records"] }); }
      else setResult({ ok: false, text: r.message });
    } catch { setResult({ ok: false, text: "We couldn't prepare your summary. Please try again." }); }
    finally { setBusy(false); }
  }
  return <>
    <PageHeader title="Wellness Summary" subtitle="Bring your reports and Doctor-Visit Summary together." />
    <section className="space-y-5 border-b border-border pb-8">
      <h2 className="text-xl font-semibold">Prepare your summary</h2>
      <div className="rounded-lg border border-border bg-card p-5">
        <h3 className="font-semibold">Consent for AI-Powered Wellness Summary</h3>
        <p className="mt-3 leading-relaxed">I agree to allow MenoWise AI to securely access and process my saved wellness records and selected uploaded health reports to generate a personalised Wellness Summary using AI.</p>
        <p className="mt-3 font-medium">I understand that:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
          <li>My information will be processed to generate wellness-related insights.</li>
          <li>The summary is for general wellness education and is not a medical diagnosis or treatment.</li>
          <li>My health information will be handled securely.</li>
          <li>I can withdraw my consent at any time.</li>
        </ul>
        <label className="mt-4 flex items-center gap-2 font-medium">
          <input id="wellness-consent" type="checkbox" checked={consented} onChange={e => setConsented(e.target.checked)} className="h-4 w-4 accent-primary" />
          I have read and agree to the above.
        </label>
      </div>
      <Button onClick={generate} disabled={busy || !consented}>{busy ? "Preparing your summary…" : result && !result.ok ? "Try again" : "Generate Wellness Summary"}</Button>
      {result && (result.ok
        ? <article className="rounded-lg border border-border bg-card p-5"><p className="whitespace-pre-wrap leading-relaxed">{result.text}</p><p className="mt-3 text-sm text-muted-foreground">For discussion with your healthcare professional; not medical advice.</p></article>
        : <p role="alert" className="text-sm text-destructive">{result.text}</p>)}
    </section>
    <h2 className="mb-4 mt-8 text-xl font-semibold">Previous Wellness Summaries</h2>
    {!data.summaries.length && <p className="text-muted-foreground">No Wellness Summaries saved yet.</p>}
    {data.summaries.map(item => <article key={item.id} className="mb-4 rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">{new Date(item.created_at).toLocaleDateString()}</h3><p className="mt-3 whitespace-pre-wrap leading-relaxed">{summaryText(item.wellness_content)}</p><p className="mt-3 text-sm text-muted-foreground">For discussion with your healthcare professional; not medical advice.</p></article>)}
  </>;
}
