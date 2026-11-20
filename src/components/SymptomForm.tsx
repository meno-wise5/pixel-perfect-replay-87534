import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { SymptomIcon } from "@/components/SymptomIcon";
import { SYMPTOM_GALLERY } from "@/lib/symptom-gallery";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CONTEXT_TAGS,
  SYMPTOMS,
  toLocalDateKey,
  validateEntry,
  type EntryErrors,
  type ContextTag,
  type EntryInput,
  type Symptom,
} from "@/lib/symptoms";

interface Props {
  initial?: { [K in keyof EntryInput]?: EntryInput[K] | undefined } | undefined;
  submitLabel?: string | undefined;
  onSubmit: (e: EntryInput) => void | Promise<void>;
  onCancel: () => void;
}

export function SymptomForm({ initial, submitLabel = "Save", onSubmit, onCancel }: Props) {
  const [date, setDate] = useState(initial?.date ?? toLocalDateKey(new Date()));
  const [symptom, setSymptom] = useState<Symptom | undefined>(initial?.symptom);
  const [context, setContext] = useState<ContextTag | undefined>(initial?.context);
  const [severity, setSeverity] = useState<string>(initial?.severity?.toString() ?? "5");
  const [duration, setDuration] = useState(initial?.durationMinutes?.toString() ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<EntryErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const input: { [K in keyof EntryInput]?: EntryInput[K] | undefined } = {
      date,
      symptom,
      context,
      severity: severity === "" ? NaN : Number(severity),
      durationMinutes: duration === "" ? undefined : Number(duration),
      notes: notes.trim() || undefined,
    };
    const errs = validateEntry(input);
    if (date > toLocalDateKey(new Date())) errs.date = "The date can't be in the future.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(input as EntryInput);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Your entry couldn't be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const sevNum = Number(severity);
  const missing = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {missing && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Some required fields are missing or need a second look.
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="date">Date of symptom *</Label>
        <Input id="date" type="date" value={date} max={toLocalDateKey(new Date())} onChange={(e) => setDate(e.target.value)} className="max-w-xs" />
        <FieldError msg={errors.date} />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Symptom *</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SYMPTOMS.map((s) => (
            <Button key={s} type="button" variant="outline" aria-pressed={symptom === s} disabled={submitting} onClick={() => setSymptom(s)} className={cn("symptom-choice relative h-auto min-h-32 flex-col gap-0 overflow-hidden whitespace-normal rounded-2xl p-0 text-center", symptom === s ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary" : "border-border bg-card")}>
              <span className="block w-full overflow-hidden">
                <img src={SYMPTOM_GALLERY[s].image} alt="" aria-hidden="true" loading="lazy" width={816} height={816} className="symptom-choice-photo h-28 w-full object-cover sm:h-32" />
              </span>
              <span className="flex w-full items-center justify-center gap-2 px-2 py-3">
                <SymptomIcon symptom={s} className="symptom-choice-icon h-6 w-6" />
                <span className="min-h-10 text-sm leading-5">{s}</span>
              </span>
              {symptom === s && <Check aria-hidden="true" className="absolute right-2 top-2 h-5 w-5 rounded-full bg-card p-0.5 text-primary shadow-soft" />}
            </Button>
          ))}
        </div>
        <FieldError msg={errors.symptom} />
      </fieldset>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="severity">Severity (0–10) *</Label>
          <Input
            id="severity"
            type="number"
            min={0}
            max={10}
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-20 text-center"
          />
        </div>
        <Slider
          min={0}
          max={10}
          step={1}
          value={[Number.isFinite(sevNum) ? Math.min(10, Math.max(0, sevNum)) : 0]}
          onValueChange={([v]) => setSeverity(String(v))}
          aria-label="Severity slider"
        />
        <div className="flex justify-between text-xs text-muted-foreground"><span>0 · none</span><span>10 · very strong</span></div>
        <FieldError msg={errors.severity} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="duration">Duration in minutes (optional)</Label>
          <Input id="duration" type="number" min={0} value={duration} onChange={(e) => setDuration(e.target.value)} />
          <FieldError msg={errors.durationMinutes} />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Where are you in your journey? *</legend>
        <p className="text-xs text-muted-foreground">Your own choice — this is never a diagnosis.</p>
        <div className="flex flex-wrap gap-2">
          {CONTEXT_TAGS.map((c) => (
            <Chip key={c} active={context === c} onClick={() => setContext(c)}>{c}</Chip>
          ))}
        </div>
        <FieldError msg={errors.context} />
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything you'd like to remember…" />
      </div>

      {submitError && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">Your entry couldn't be saved: {submitError}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={submitting}>{submitting ? "Saving…" : submitLabel}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>Cancel</Button>
      </div>
    </form>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary",
      )}
    >
      {children}
    </Button>
  );
}

function FieldError({ msg }: { msg?: string | undefined }) {
  return msg ? <p className="text-sm text-destructive">{msg}</p> : null;
}
