import { BatteryLow, Brain, CalendarHeart, CloudSun, Droplets, Flame, Leaf, MoonStar, Scale, BedDouble } from "lucide-react";
import type { Symptom } from "@/lib/symptoms";
import { cn } from "@/lib/utils";

const icons = {
  "Hot flashes": Flame,
  "Night sweats": MoonStar,
  "Menstrual changes": CalendarHeart,
  "Mood changes": CloudSun,
  "Joint and muscular pain": Leaf,
  "Fatigue": BatteryLow,
  "Sleep disturbances": BedDouble,
  "Brain fog and concentration": Brain,
  "Weight and appetite": Scale,
  "Genitourinary issues": Droplets,
} satisfies Record<Symptom, typeof Flame>;

const tones = {
  "Hot flashes": "bg-accent text-accent-foreground",
  "Night sweats": "bg-secondary text-secondary-foreground",
  "Menstrual changes": "bg-accent text-accent-foreground",
  "Mood changes": "bg-secondary text-secondary-foreground",
  "Joint and muscular pain": "bg-primary/10 text-foreground",
  "Fatigue": "bg-accent text-accent-foreground",
  "Sleep disturbances": "bg-secondary text-secondary-foreground",
  "Brain fog and concentration": "bg-primary/10 text-foreground",
  "Weight and appetite": "bg-accent text-accent-foreground",
  "Genitourinary issues": "bg-secondary text-secondary-foreground",
} satisfies Record<Symptom, string>;

export function SymptomIcon({ symptom, className }: { symptom: Symptom; className?: string }) {
  const Icon = icons[symptom];
  return <span aria-hidden="true" className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full", tones[symptom], className)}><Icon className="h-5 w-5" strokeWidth={1.7} /></span>;
}