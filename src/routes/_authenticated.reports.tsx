import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Upload, Eye, Download, Trash2, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteHealthReport, editHealthReport, listHealthRecords, reportAccess, uploadHealthReport } from "@/lib/health-reports.functions";
import { validateReport } from "@/lib/health-reports";

export const healthRecordsQuery = queryOptions({ queryKey: ["health-records"], queryFn: () => listHealthRecords() });
export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "My Health Reports · MenoWise AI" }, { name: "description", content: "Keep your health reports private and accessible in your MenoWise journey." }, { property: "og:title", content: "My Health Reports · MenoWise AI" }, { property: "og:description", content: "Upload and manage your private health reports." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(healthRecordsQuery),
  component: ReportsPage,
});
function ReportsPage() {
  const { data } = useSuspenseQuery(healthRecordsQuery);
  const queryClient = useQueryClient();
  const upload = useServerFn(uploadHealthReport), edit = useServerFn(editHealthReport), remove = useServerFn(deleteHealthReport), access = useServerFn(reportAccess);
  const [busy, setBusy] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState("");
  const [editDate, setEditDate] = useState("");
  const [fileKey, setFileKey] = useState(0);
  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    try { await action(); await queryClient.invalidateQueries({ queryKey: ["health-records"] }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(null); }
  }
  async function open(id: string, download: boolean) {
    // Open synchronously so a delayed private link is not blocked as a popup.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try { const result = await access({ data: { id, download } }); if (tab) tab.location.href = result.url; else window.location.assign(result.url); }
    catch (error) { tab?.close(); toast.error(error instanceof Error ? error.message : "Report could not be opened."); }
  }
  return <>
    <PageHeader title="My Health Reports" subtitle="Your reports, kept privately in one place." />
    <form className="mb-8 space-y-4 border-b border-border pb-6" onSubmit={(event) => { event.preventDefault(); if (!file) return; void run("upload", async () => {
      validateReport(file); const form = new FormData(); form.set("file", file); form.set("report_category", category); form.set("report_date", date);
      await upload({ data: form }); setFile(null); setFileKey(value => value + 1); setCategory(""); setDate(""); toast.success("Report uploaded privately");
    }); }}>
      <div className="space-y-2"><Label htmlFor="report-file">Health report · PDF, JPG, JPEG or PNG · up to 10 MB</Label><Input key={fileKey} id="report-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={busy !== null} onChange={event => { const selected = event.target.files?.[0]; if (!selected) { setFile(null); return; } try { validateReport(selected); setFile(selected); } catch (error) { setFile(null); event.target.value = ""; toast.error(error instanceof Error ? error.message : "Invalid file"); } }} /></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="report-category">Report category (optional)</Label><Input id="report-category" value={category} maxLength={120} onChange={e => setCategory(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="report-date">Report date (optional)</Label><Input id="report-date" type="date" value={date} onChange={e => setDate(e.target.value)} /></div></div>
      <Button disabled={!file || busy !== null} type="submit">{busy === "upload" ? <Loader2 className="animate-spin" /> : <Upload />} Upload Health Report</Button>
    </form>
    <h2 className="mb-4 text-xl font-semibold">Saved reports</h2>
    {!data.reports.length && <p className="text-muted-foreground">No reports uploaded yet.</p>}
    <div className="space-y-4">{data.reports.map(report => <article key={report.id} className="rounded-lg border border-border bg-card p-5">
      <h3 className="break-all font-semibold">{report.file_name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{report.report_category || "Uncategorised"} · Uploaded {new Date(report.created_at).toLocaleDateString()} · {report.processing_status}</p>
      {report.report_date && <p className="mt-1 text-sm text-muted-foreground">Report date: {report.report_date}</p>}
      {editing === report.id && <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><Label htmlFor={`category-${report.id}`}>Category</Label><Input id={`category-${report.id}`} maxLength={120} value={editCategory} onChange={e => setEditCategory(e.target.value)} /></div><div><Label htmlFor={`date-${report.id}`}>Report date</Label><Input id={`date-${report.id}`} type="date" value={editDate} onChange={e => setEditDate(e.target.value)} /></div></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void open(report.id, false)}><Eye /> View</Button>
        <Button variant="outline" onClick={() => void open(report.id, true)}><Download /> Download</Button>
        {editing === report.id ? <Button variant="outline" disabled={busy !== null} onClick={() => void run(report.id, async () => { await edit({ data: { id: report.id, report_category: editCategory, report_date: editDate } }); setEditing(null); })}><Save /> Save details</Button> : <Button variant="outline" onClick={() => { setEditing(report.id); setEditCategory(report.report_category ?? ""); setEditDate(report.report_date ?? ""); }}>Edit details</Button>}
        <Button variant="outline" disabled={busy !== null} onClick={() => { if (window.confirm(`Delete ${report.file_name}?`)) void run(report.id, () => remove({ data: { id: report.id } })); }}><Trash2 /> Delete</Button>
      </div>
    </article>)}</div>
  </>;
}