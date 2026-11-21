import { useState } from "react";
import { Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SymptomIcon } from "@/components/SymptomIcon";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";
import { SYMPTOM_GALLERY } from "@/lib/symptom-gallery";
import { cn } from "@/lib/utils";

export function SymptomChoices({ selected, onToggle, disabled = false, showInfo = false, balanced = false }: {
  selected: readonly Symptom[]; onToggle: (symptom: Symptom) => void; disabled?: boolean; showInfo?: boolean; balanced?: boolean;
}) {
  const [info, setInfo] = useState<Symptom | null>(null);
  return <div className={cn("grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6", balanced && "gap-x-4 gap-y-5 sm:gap-x-6")}>
    {SYMPTOMS.map((symptom) => <div key={symptom} className={cn("group relative min-w-0", balanced && "sm:last:col-start-2")}>
      <Button type="button" variant="outline" aria-pressed={selected.includes(symptom)} disabled={disabled} onClick={() => onToggle(symptom)}
        className={cn("symptom-choice relative h-auto min-h-32 w-full flex-col gap-0 overflow-hidden whitespace-normal rounded-2xl p-0 text-center", balanced && "rounded-xl shadow-soft", selected.includes(symptom) ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary" : "border-border bg-card")}>
        <span className={cn("block w-full overflow-hidden", balanced && "aspect-[4/3] bg-peach/50")}><img src={SYMPTOM_GALLERY[symptom].image} alt="" aria-hidden="true" loading="lazy" width={816} height={816} className={cn("symptom-choice-photo h-auto w-full object-contain", balanced && "h-full")} /></span>
        <span className={cn("flex w-full items-center justify-center gap-2 px-2 py-3", balanced && "min-h-14 py-2")}><SymptomIcon symptom={symptom} className="symptom-choice-icon h-6 w-6 shrink-0" /><span className={cn("min-h-10 text-sm leading-5", balanced && "flex min-h-10 min-w-0 items-center font-semibold text-plum")}>{symptom}</span></span>
        {selected.includes(symptom) && <Check aria-hidden="true" className="absolute right-2 top-2 h-5 w-5 rounded-full bg-card p-0.5 text-primary shadow-soft" />}
      </Button>
      {showInfo && <>
        <Button type="button" variant="secondary" size="icon" aria-label={`About ${symptom}`} aria-expanded={info === symptom} disabled={disabled} onClick={() => setInfo(info === symptom ? null : symptom)} className="absolute left-2 top-2 h-7 w-7 rounded-full shadow-soft"><Info className="h-4 w-4" /></Button>
        <p role="tooltip" className={cn("pointer-events-none absolute inset-x-1 top-10 z-10 rounded-xl bg-card p-3 text-sm shadow-soft", info === symptom ? "visible" : "invisible md:group-hover:visible")}>{SYMPTOM_GALLERY[symptom].tip}</p>
      </>}
    </div>)}
  </div>;
}