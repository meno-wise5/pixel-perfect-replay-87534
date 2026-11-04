import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { SymptomForm } from "@/components/SymptomForm";
import { DeliveryStatus } from "@/components/DeliveryStatus";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sortedEntries, useApp } from "@/lib/store";
import { formatDate, SYMPTOMS, type SymptomEntry } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "Symptom History · MenoWise AI" },
      { name: "description", content: "Review, edit and filter your recorded symptoms." },
      { property: "og:title", content: "Symptom History · MenoWise AI" },
      { property: "og:description", content: "Review, edit and filter your recorded symptoms." },
    ],
  }),
  component: History,
});

function History() {
  const { entries, updateEntry, deleteEntry, clearSamples } = useApp();
  const [symptom, setSymptom] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<SymptomEntry | null>(null);
  const [deleting, setDeleting] = useState<SymptomEntry | null>(null);

  const rangeError = from && to && from > to ? "The start date must be before the end date." : null;
  const list = sortedEntries(entries).filter(
    (e) => (symptom === "all" || e.symptom === symptom) && (!from || e.date >= from) && (!to || e.date <= to),
  );
  const filtered = symptom !== "all" || from || to;

  return (
    <>
      <PageHeader title="Symptom History" subtitle="Everything you've recorded, newest first." />

      <div className="mb-6 grid gap-4 rounded-3xl bg-card p-5 shadow-soft sm:grid-cols-4 sm:items-end">
        <div className="space-y-2 sm:col-span-2">
          <Label>Symptom</Label>
          <Select value={symptom} onValueChange={setSymptom}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All symptoms</SelectItem>
              {SYMPTOMS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label htmlFor="from">From</Label><Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="to">To</Label><Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        {rangeError && <p role="alert" className="text-sm text-destructive sm:col-span-4">{rangeError}</p>}
        {filtered && (
          <Button variant="ghost" size="sm" className="justify-self-start sm:col-span-4" onClick={() => { setSymptom("all"); setFrom(""); setTo(""); }}>Clear filters</Button>
        )}
      </div>

      {entries.some((e) => e.sample) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm">
          <span>Entries marked <strong>Sample data</strong> are synthetic examples for this demo.</span>
          <Button variant="outline" size="sm" onClick={() => { clearSamples(); toast("Sample data removed"); }}>Remove sample data</Button>
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-3xl bg-card p-10 text-center shadow-soft">
          <p className="font-display text-xl">No records available</p>
          <p className="mt-2 text-muted-foreground">{filtered ? "Nothing matches these filters." : "You haven't recorded any symptoms yet."}</p>
          {!filtered && <Button asChild className="mt-4"><Link to="/track">Add Symptom</Link></Button>}
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((e) => (
            <li key={e.id} className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{e.symptom}</p>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold">{e.severity}/10</span>
                  {e.sample && <Badge variant="outline">Sample data</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatDate(e.date)}{e.durationMinutes !== undefined && ` · ${e.durationMinutes} min`} · {e.context}
                </p>
                {e.notes && <p className="text-sm">{e.notes}</p>}
                <DeliveryStatus entry={e} />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={e.delivery?.status === "sending"} onClick={() => setEditing(e)}><Pencil className="h-4 w-4" /> Edit</Button>
                <Button variant="outline" size="sm" onClick={() => setDeleting(e)}><Trash2 className="h-4 w-4" /> Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>Edit entry</DialogTitle></DialogHeader>
          {editing && (
            <SymptomForm
              initial={editing}
              submitLabel="Save changes"
              onSubmit={(input) => { updateEntry(editing.id, input); setEditing(null); toast.success("Entry updated"); }}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && `${deleting.symptom} on ${formatDate(deleting.date)} will be removed. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (deleting) deleteEntry(deleting.id); setDeleting(null); toast("Entry deleted"); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
