import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { SymptomForm } from "@/components/SymptomForm";
import { DeliveryStatus } from "@/components/DeliveryStatus";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sortedEntries, useApp } from "@/lib/store";
import { formatDate, SYMPTOMS, type SymptomEntry } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [
    { title: "Symptom History · MenoWise AI" },
    { name: "description", content: "Review, edit and filter your saved symptoms." },
    { property: "og:title", content: "Symptom History · MenoWise AI" },
    { property: "og:description", content: "Review, edit and filter your saved symptoms." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: History,
});

function History() {
  const { entries, updateEntry, deleteEntry } = useApp();
  const [symptom, setSymptom] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<SymptomEntry | null>(null);
  const [deleting, setDeleting] = useState<SymptomEntry | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const rangeError = from && to && from > to ? "The start date must be before the end date." : null;
  const list = sortedEntries(entries).filter((entry) => (symptom === "all" || entry.symptom === symptom) && (!from || entry.date >= from) && (!to || entry.date <= to));
  const filtered = symptom !== "all" || from || to;

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteSaving(true);
    try {
      await deleteEntry(deleting.id);
      setDeleting(null);
      toast("Entry deleted");
    } catch (error) {
      toast.error("Entry couldn't be deleted", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setDeleteSaving(false);
    }
  };

  return <>
    <PageHeader tone="track" title="Symptom History" subtitle="Everything you've recorded, newest first." />
    <div className="mb-6 grid gap-4 rounded-3xl bg-card p-5 shadow-soft sm:grid-cols-4 sm:items-end">
      <div className="space-y-2 sm:col-span-2"><Label>Symptom</Label><Select value={symptom} onValueChange={setSymptom}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All symptoms</SelectItem>{SYMPTOMS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-2"><Label htmlFor="from">From</Label><Input id="from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="to">To</Label><Input id="to" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></div>
      {rangeError && <p role="alert" className="text-sm text-destructive sm:col-span-4">{rangeError}</p>}
      {filtered && <Button variant="ghost" size="sm" className="justify-self-start sm:col-span-4" onClick={() => { setSymptom("all"); setFrom(""); setTo(""); }}>Clear filters</Button>}
    </div>
    {list.length === 0 ? <div className="rounded-3xl bg-card p-10 text-center shadow-soft"><p className="font-display text-xl">No records available</p><p className="mt-2 text-muted-foreground">{filtered ? "Nothing matches these filters." : "You haven't recorded any symptoms yet."}</p>{!filtered && <Button asChild className="mt-4"><Link to="/track">Add Symptom</Link></Button>}</div> : <ul className="space-y-3">{list.map((entry) => <li key={entry.id} className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{entry.symptom}</p><span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold">{entry.severity}/10</span></div><p className="text-sm text-muted-foreground">{formatDate(entry.date)}{entry.durationMinutes !== undefined && ` · ${entry.durationMinutes} min`} · {entry.context}</p>{entry.notes && <p className="text-sm">{entry.notes}</p>}<DeliveryStatus entry={entry} /></div>
      <div className="flex gap-2"><Button variant="outline" size="sm" disabled={entry.delivery?.status === "sending"} onClick={() => setEditing(entry)}><Pencil className="h-4 w-4" /> Edit</Button><Button variant="outline" size="sm" onClick={() => setDeleting(entry)}><Trash2 className="h-4 w-4" /> Delete</Button></div>
    </li>)}</ul>}
    <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>Edit entry</DialogTitle></DialogHeader>{editing && <SymptomForm initial={editing} submitLabel="Save changes" onSubmit={async (input) => { await updateEntry(editing.id, input); setEditing(null); toast.success("Entry updated"); }} onCancel={() => setEditing(null)} />}</DialogContent></Dialog>
    <AlertDialog open={!!deleting} onOpenChange={(open) => !open && !deleteSaving && setDeleting(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this entry?</AlertDialogTitle><AlertDialogDescription>{deleting && `${deleting.symptom} on ${formatDate(deleting.date)} will be removed. This can't be undone.`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={deleteSaving}>Cancel</AlertDialogCancel><AlertDialogAction disabled={deleteSaving} onClick={(event) => { event.preventDefault(); void confirmDelete(); }}>{deleteSaving ? "Deleting…" : "Delete"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
