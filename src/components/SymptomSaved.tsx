import { ArrowRight, Check, Flower2, Plus, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SymptomIcon } from "@/components/SymptomIcon";
import { formatDate, type SymptomEntry } from "@/lib/symptoms";

export function SymptomSaved({ entry, onAddAnother }: { entry: SymptomEntry; onAddAnother: () => void }) {
  return <section className="py-8 text-center" aria-labelledby="symptom-saved-title">
    <div aria-hidden="true" className="save-bloom relative mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-secondary">
      <Flower2 className="h-16 w-16 text-plum" strokeWidth={1.25} />
      <Sparkles className="save-sparkle absolute -right-2 top-1 h-7 w-7 text-primary" />
      <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-5 w-5" /></span>
    </div>
    <h2 id="symptom-saved-title" className="text-2xl font-semibold" role="status">A moment for you, recorded.</h2>
    <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">Your symptom is saved. Your journey is yours, at your own pace.</p>
    <div className="mt-6 flex items-center justify-center gap-3 text-left">
      <SymptomIcon symptom={entry.symptom} />
      <div><p className="font-medium">{entry.symptom}</p><p className="text-sm text-muted-foreground">{formatDate(entry.date)} · {entry.severity}/10</p></div>
    </div>
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      <Button asChild><Link to="/dashboard">Back to my journey <ArrowRight /></Link></Button>
      <Button variant="outline" onClick={onAddAnother}><Plus /> Add another symptom</Button>
    </div>
    <Button asChild variant="link" className="mt-3"><Link to="/history">View saved symptoms</Link></Button>
  </section>;
}