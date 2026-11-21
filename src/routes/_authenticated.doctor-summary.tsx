import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Download, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { requestDoctorSummary } from "@/lib/doctor-summary.functions";
import { basedOnLine, failAction, validRange, type SummaryFail, type SummaryOk } from "@/lib/doctor-summary";
import { toLocalDateKey } from "@/lib/symptoms";

const TITLE = "Doctor-Visit Summary · MenoWise AI";
const DESC = "Prepare a short summary of your recorded symptoms, check-ins, periods and wellness activities for your next appointment.";
export const Route = createFileRoute("/_authenticated/doctor-summary")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESC },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESC },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: DoctorSummaryPage,
});

export function DoctorSummaryPage() {
  const navigate = useNavigate();
  const ask = useServerFn(requestDoctorSummary);
  const queryClient = useQueryClient();
  const today = new Date();
  const [end, setEnd] = useState(toLocalDateKey(today));
  const [start, setStart] = useState(toLocalDateKey(new Date(today.getTime() - 29 * 86400000)));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SummaryOk | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [failure, setFailure] = useState<SummaryFail | null>(null);
  const rangeOk = validRange(start, end);

  async function signOut() { await supabase.auth.signOut(); navigate({ to: "/auth" }); }

  async function generate() {
    if (!rangeOk) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate({ to: "/auth" }); return; }
    setBusy(true); setFailure(null); setResult(null); setResultOpen(false);
    try {
      const call = () => ask({ data: { start_date: start, end_date: end } }).catch((): SummaryFail => ({ ok: false, httpStatus: 401, error_code: "invalid_token", message: "Please sign in again." }));
      let r = await call();
      if (!r.ok && failAction(r) === "refresh") {
        const { error } = await supabase.auth.refreshSession();
        if (!error) r = await call();
        if (!r.ok && failAction(r) === "refresh") { toast.error("Your sign-in has expired. Please sign in again."); await signOut(); return; }
      }
      if (r.ok) { setResult(r); await queryClient.invalidateQueries({ queryKey: ["health-records"] }); if (r.saved === false) toast.error("Your summary is ready, but could not be saved. Download a copy before leaving this page."); return; }
      if (failAction(r) === "signout") { toast.error("Something went wrong with your account session"); await signOut(); return; }
      setFailure(r);
    } catch {
      setFailure({ ok: false, httpStatus: 0, error_code: "network", message: "We couldn't reach the summary service. Please try again." });
    } finally { setBusy(false); }
  }

  async function copy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.summary);
    toast.success("Summary copied");
  }

  async function pdf() {
    if (!result) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    doc.setFontSize(16); doc.text("MenoWise AI — Doctor-Visit Summary", 14, 18);
    doc.setFontSize(10);
    doc.text(`Period: ${result.start_date || start} to ${result.end_date || end}`, 14, 26);
    doc.text(`Generated on ${new Date(result.generated_at).toLocaleString()}`, 14, 32);
    doc.setFontSize(11);
    let y = 42;
    for (const para of result.summary.split(/\n\s*\n/)) {
      const lines = doc.splitTextToSize(para.trim(), 180);
      if (y + lines.length * 6 > 280) { doc.addPage(); y = 18; }
      doc.text(lines, 14, y); y += lines.length * 6 + 4;
    }
    doc.save(`meno-doctor-summary-${result.start_date || start}_${result.end_date || end}.pdf`);
  }

  const action = failure ? failAction(failure) : null;
  const based = result ? basedOnLine(result.module_status) : "";

  return <>
    <PageHeader title="Doctor-Visit Summary" subtitle="Bring your menopause journey together in a simple summary for your next doctor's appointment." />
    <section className="lift-card mb-6 rounded-3xl border border-border bg-card p-6 shadow-soft">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="ds-start">Start date</Label><Input id="ds-start" type="date" value={start} max={end} onChange={(e) => setStart(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="ds-end">End date</Label><Input id="ds-end" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></div>
      </div>
      {!rangeOk && <p role="alert" className="mt-2 text-sm text-destructive">The start date must be on or before the end date.</p>}
      {action === "period" && <p role="alert" className="mt-2 text-sm text-destructive">{failure?.message}</p>}
      <Button className="mt-5" size="lg" disabled={busy || !rangeOk} onClick={generate}>
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Preparing your summary…</> : "Generate summary"}
      </Button>
      {busy && <p className="mt-2 text-sm text-muted-foreground">This can take up to a minute.</p>}
    </section>

    {action === "retry" && failure && <section role="alert" className="mb-6 rounded-3xl border border-destructive/40 bg-card p-6">
      <p className="text-sm">{failure.message}</p>
      <Button variant="outline" className="mt-3" onClick={generate}><RotateCcw className="h-4 w-4" /> Try again</Button>
    </section>}

    {result && <section className="lift-card rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h2 className="text-xl font-semibold">Your summary</h2>
      {result.saved === true && <p className="mt-1 text-sm text-muted-foreground">Saved privately for your Wellness Summary.</p>}
      <p className="mt-1 text-sm text-muted-foreground">{result.start_date || start} to {result.end_date || end} · Generated on {new Date(result.generated_at).toLocaleString()}</p>
      {based && <p className="mt-1 text-xs text-muted-foreground">{based}</p>}
      {resultOpen
        ? <div className="mt-4 space-y-3 whitespace-pre-line leading-relaxed">{result.summary.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
        : <p className="mt-4 leading-relaxed">{summaryPreview(result.summary)}</p>}
      {result.status === "limited" && <p className="mt-4 rounded-2xl bg-peach p-3 text-sm text-berry">Try choosing a wider date range to include more of your records.</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setResultOpen(!resultOpen)} aria-expanded={resultOpen}>{resultOpen ? "Close Summary" : "View Summary"}</Button>
        <Button variant="outline" onClick={pdf}><Download className="h-4 w-4" /> Download PDF</Button>
        <Button variant="outline" onClick={copy}><Copy className="h-4 w-4" /> Copy</Button>
      </div>
    </section>}
  </>;
}

function summaryPreview(text: string) {
  const flat = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).join(" ");
  return flat.length > 220 ? `${flat.slice(0, 220)}…` : flat;
}
