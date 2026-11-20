import { useState } from "react";
import { Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SymptomIcon } from "@/components/SymptomIcon";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";
import { SYMPTOM_GALLERY } from "@/lib/symptom-gallery";
import { cn } from "@/lib/utils";

export function SymptomChoices({ selected, onToggle, disabled = false, showInfo = false }: {
  selected: readonly Symptom[]; onToggle: (symptom: Symptom) => void; disabled?: boolean; showInfo?: boolean;
}) {
  const [info, setInfo] = useState<Symptom | null>(null);
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    {SYMPTOMS.map((symptom) => <div key={symptom} className="group relative min-w-0">
      <Button type="button" variant="outline" aria-pressed={selected.includes(symptom)} disabled={disabled} onClick={() => onToggle(symptom)}
        className={cn("symptom-choice relative h-auto min-h-32 w-full flex-col gap-0 overflow-hidden whitespace-normal rounded-2xl p-0 text-center", selected.includes(symptom) ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary" : "border-border bg-card")}>
        <span className="block w-full overflow-hidden"><img src={SYMPTOM_GALLERY[symptom].image} alt="" aria-hidden="true" loading="lazy" width={816} height={816} className="symptom-choice-photo h-28 w-full object-cover sm:h-32" /></span>
        <span className="flex w-full items-center justify-center gap-2 px-2 py-3"><SymptomIcon symptom={symptom} className="symptom-choice-icon h-6 w-6" /><span className="min-h-10 text-sm leading-5">{symptom}</span></span>
        {selected.includes(symptom) && <Check aria-hidden="true" className="absolute right-2 top-2 h-5 w-5 rounded-full bg-card p-0.5 text-primary shadow-soft" />}
      </Button>
      {showInfo && <>
        <Button type="button" variant="secondary" size="icon" aria-label={`About ${symptom}`} aria-expanded={info === symptom} disabled={disabled} onClick={() => setInfo(info === symptom ? null : symptom)} className="absolute left-2 top-2 h-7 w-7 rounded-full shadow-soft"><Info className="h-4 w-4" /></Button>
        <p role="tooltip" className={cn("pointer-events-none absolute inset-x-1 top-10 z-10 rounded-xl bg-card p-3 text-sm shadow-soft", info === symptom ? "visible" : "invisible md:group-hover:visible")}>{SYMPTOM_GALLERY[symptom].tip}</p>
      </>}
    </div>)}
  </div>;
}