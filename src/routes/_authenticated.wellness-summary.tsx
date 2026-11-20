import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listHealthRecords } from "@/lib/health-reports.functions";
import { summaryText } from "@/lib/health-reports";

const recordsQuery = queryOptions({ queryKey: ["health-records"], queryFn: () => listHealthRecords() });
export const Route = createFileRoute("/_authenticated/wellness-summary")({
  head: () => ({ meta: [{ title: "Wellness Summary · MenoWise AI" }, { name: "description", content: "Review saved wellness summaries and select private records for your next summary." }, { property: "og:title", content: "Wellness Summary · MenoWise AI" }, { property: "og:description", content: "Bring your private reports and doctor summary together." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(recordsQuery), component: WellnessSummary,
});
function WellnessSummary() {
  const { data } = useSuspenseQuery(recordsQuery);
  const [doctor, setDoctor] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  return <>
    <PageHeader title="Wellness Summary" subtitle="Bring your reports and Doctor-Visit Summary together." />
    <section className="space-y-5 border-b border-border pb-8">
      <h2 className="text-xl font-semibold">Prepare your summary</h2>
      {!data.doctors.length ? <p>No saved Doctor-Visit Summary yet. <Link className="font-semibold text-primary underline" to="/doctor-summary">Generate a Doctor-Visit Summary</Link></p> : <fieldset className="space-y-2"><legend className="mb-2 font-semibold">Doctor-Visit Summary</legend>{data.doctors.map(item => <Label key={item.id} className="flex items-center gap-3"><input type="radio" name="doctor-summary" value={item.id} checked={doctor === item.id} onChange={() => setDoctor(item.id)} />{item.start_date} to {item.end_date}</Label>)}</fieldset>}
      {!data.reports.length ? <p>No health reports uploaded. <Link className="font-semibold text-primary underline" to="/reports">Upload a health report</Link></p> : <fieldset className="space-y-3"><legend className="mb-2 font-semibold">Reports to include</legend>{data.reports.map(item => <Label key={item.id} className="flex items-start gap-3 break-all"><input type="checkbox" checked={selected.includes(item.id)} onChange={e => setSelected(previous => e.target.checked ? [...previous, item.id] : previous.filter(id => id !== item.id))} />{item.file_name}</Label>)}</fieldset>}
      <div className="space-y-2"><Label htmlFor="wellness-comments">Comments (optional)</Label><Input id="wellness-comments" maxLength={2000} /></div>
      <Label className="flex items-start gap-3 leading-relaxed"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I agree to share these selected reports and my Doctor-Visit Summary with n8n and its AI service to prepare a Wellness Summary.</Label>
      <Button disabled>Generate Wellness Summary</Button>
      <p className="text-sm text-muted-foreground">Wellness Summary generation is not connected yet. No reports or comments are being sent.</p>
    </section>
    <h2 className="mb-4 mt-8 text-xl font-semibold">Previous Wellness Summaries</h2>
    {!data.summaries.length && <p className="text-muted-foreground">No Wellness Summaries saved yet.</p>}
    {data.summaries.map(item => <article key={item.id} className="mb-4 rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">{new Date(item.created_at).toLocaleDateString()}</h3><p className="mt-3 whitespace-pre-wrap leading-relaxed">{summaryText(item.wellness_content)}</p><p className="mt-3 text-sm text-muted-foreground">For discussion with your healthcare professional; not medical advice.</p></article>)}
  </>;
}