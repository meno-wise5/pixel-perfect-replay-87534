import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listWellnessRecords, requestWellnessSummary, saveWellnessConsent, type WellnessResult } from "@/lib/wellness-summary.functions";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { WELLNESS_CONSENT_VERSION, wellnessSections } from "@/lib/wellness-content";
import { Download, LoaderCircle } from "lucide-react";
import { downloadWellnessPdf } from "@/lib/wellness-pdf";

const recordsQuery = queryOptions({ queryKey: ["wellness-records"], queryFn: () => listWellnessRecords() });

export const Route = createFileRoute("/_authenticated/wellness-summary")({
  head: () => ({ meta: [{ title: "Wellness Summary · MenoWise AI" }, { name: "description", content: "Bring your saved health records and uploaded reports together for a personalised wellness overview." }, { property: "og:title", content: "Wellness Summary · MenoWise AI" }, { property: "og:description", content: "Bring your saved health records and uploaded reports together for a personalised wellness overview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(recordsQuery),
  component: WellnessSummary,
});

export function WellnessSummary() {
  const { data } = useSuspenseQuery(recordsQuery);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [consentBusy, setConsentBusy] = useState(false);
  const [agreementChecked, setAgreementChecked] = useState(false);
  const consented = data.consent?.granted === true && data.consent.consent_version === WELLNESS_CONSENT_VERSION;
  const locked = useRef(false);
  const saveConsent = useServerFn(saveWellnessConsent);
  const requestSummary = useServerFn(requestWellnessSummary);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [result, setResult] = useState<WellnessResult | null>(null);
  const [consentError, setConsentError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  async function changeConsent(granted: boolean) {
    if (locked.current || consentBusy) return;
    setConsentBusy(true); setConsentError("");
    try {
      const consent = await saveConsent({ data: { granted } });
      qc.setQueryData(recordsQuery.queryKey, { ...data, consent });
      setAgreementChecked(false);
      if (!granted) { setResult(null); setRequestId(null); }
    } catch { setConsentError("Your consent change could not be saved. Please try again."); }
    finally { setConsentBusy(false); }
  }
  async function generate() {
    if (locked.current || !consented || consentBusy) return;
    locked.current = true;
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id); setBusy(true); setResult(null);
    try {
      const r = await requestSummary({ data: { request_id: id, ai_consent: true } });
      setResult(r); setResultOpen(false);
      if (r.ok) { setRequestId(null); await qc.invalidateQueries({ queryKey: recordsQuery.queryKey }); }
      else if (r.code === "consent_required") await qc.invalidateQueries({ queryKey: recordsQuery.queryKey });
    } catch { setResult({ ok: false, code: "webhook_error", message: "We couldn't prepare your summary. Please try again." }); }
    finally { setBusy(false); locked.current = false; }
  }
  return <>
    <PageHeader title="Wellness Summary" subtitle="Bring your saved health records and uploaded reports together for a personalised wellness overview." />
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
          <input id="wellness-consent" type="checkbox" checked={consented || agreementChecked} disabled={consentBusy || busy || consented} onChange={e => setAgreementChecked(e.target.checked)} className="h-4 w-4 accent-primary" />
          I have read and agree to the above.
        </label>
        <Button className="mt-4 max-w-full whitespace-normal" variant={consented ? "outline" : "default"} disabled={consentBusy || busy || (!consented && !agreementChecked)} onClick={() => void changeConsent(!consented)}>
          {consentBusy && <LoaderCircle className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />}
          {consented ? "Withdraw AI processing agreement" : "Save AI processing agreement"}
        </Button>
        {consentBusy && <p role="status" className="mt-2 text-sm text-muted-foreground">Saving your consent…</p>}
        {consentError && <p role="alert" className="mt-2 text-sm text-destructive">{consentError}</p>}
        {data.consent && !consentBusy && <p className="mt-2 text-sm text-muted-foreground">Consent {consented ? "granted" : "withdrawn"} · {new Date(data.consent.consent_timestamp).toLocaleString()}</p>}
      </div>
      <Button onClick={generate} disabled={busy || consentBusy || !consented}>{busy && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />}{busy ? "Preparing your summary…" : result && !result.ok ? "Try again" : "Generate Wellness Summary"}</Button>
      {busy && <p role="status" className="text-sm text-muted-foreground">Your records and reports are being reviewed. This may take a few minutes.</p>}
      {result && (result.ok
        ? <article className="rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">Wellness Summary · {new Date().toLocaleDateString()}</h3>
          {resultOpen ? <SummaryContent content={result.content} framed={false} /> : <p className="mt-3 leading-relaxed">{summaryPreview(result.content)}</p>}
          <Button variant="outline" className="mt-4" onClick={() => setResultOpen(!resultOpen)} aria-expanded={resultOpen}>{resultOpen ? "Close Summary" : "View Summary"}</Button>
          <Button variant="outline" className="ml-2 mt-4" onClick={() => void downloadWellnessPdf(result.content)}><Download className="size-4" /> Download PDF</Button>
        </article>
        : <p role="alert" className="text-sm text-destructive">{result.message}</p>)}
    </section>
    <h2 className="mb-4 mt-8 text-xl font-semibold">Previous Wellness Summaries</h2>
    {!data.summaries.length && <p className="text-muted-foreground">No Wellness Summaries saved yet.</p>}
    {data.summaries.map(item => <article key={item.id} className="mb-4 rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">{new Date(item.created_at).toLocaleDateString()}</h3>
      {openId === item.id ? <SummaryContent content={item.wellness_content} framed={false} /> : <p className="mt-3 leading-relaxed">{summaryPreview(item.wellness_content)}</p>}
      <Button variant="outline" className="mt-4" onClick={() => setOpenId(openId === item.id ? null : item.id)} aria-expanded={openId === item.id}>{openId === item.id ? "Close Summary" : "View Summary"}</Button>
      <Button variant="outline" className="ml-2 mt-4" onClick={() => void downloadWellnessPdf(item.wellness_content, item.created_at)}><Download className="size-4" /> Download PDF</Button>
    </article>)}
  </>;
}

function summaryPreview(content: unknown) {
  const text = wellnessSections(content).map(section => section.text).join(" ");
  return text.length > 220 ? `${text.slice(0, 220)}…` : text;
}

function SummaryContent({ content, framed = true }: { content: unknown; framed?: boolean }) {
  return <div className={framed ? "rounded-lg border border-border bg-card p-5" : "mt-4"}>
    {wellnessSections(content).map(section => <section key={section.title} className="mb-5 last:mb-0"><h3 className="font-semibold">{section.title}</h3><p className="mt-2 whitespace-pre-wrap leading-relaxed">{section.text}</p></section>)}
    <p className="mt-3 text-sm text-muted-foreground">For discussion with your healthcare professional; not medical advice.</p>
  </div>;
}
