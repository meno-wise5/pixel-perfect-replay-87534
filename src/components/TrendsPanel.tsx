import { useState } from "react";
import { Bar, BarChart, Cell, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { countBySymptom, filterByDays, neutralSummaries, type SymptomEntry } from "@/lib/symptoms";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function TrendsPanel({ entries, showSummary = true }: { entries: SymptomEntry[]; compact?: boolean; showSummary?: boolean; stacked?: boolean }) {
  const [days, setDays] = useState<7 | 30>(30);
  const inRange = filterByDays(entries, days).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const counts = countBySymptom(inRange);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{inRange.length}</span> {inRange.length === 1 ? "entry" : "entries"} recorded in the past {days} days
        </p>
        <div className="inline-flex rounded-full bg-muted p-1" role="group" aria-label="Time range">
          {([7, 30] as const).map((d) => (
            <Button
              key={d}
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              variant="ghost" size="sm"
              className={cn("h-auto rounded-full px-3 py-1 text-sm", days === d ? "bg-card font-semibold text-primary shadow-soft" : "text-muted-foreground")}
            >
              Past {d} days
            </Button>
          ))}
        </div>
      </div>

      {inRange.length < 2 ? (
        <p className="rounded-2xl bg-muted px-4 py-8 text-center text-muted-foreground">Record a few symptoms to see your personal trends.</p>
      ) : (
        <>
          <div className="grid min-w-0 gap-6">
            <figure className="min-w-0">
              <figcaption className="mb-2 text-sm font-medium">Entries per symptom</figcaption>
              <div className="overflow-x-auto">
              <div className="h-[30rem] min-w-[800px]">
                <ResponsiveContainer>
                  <BarChart data={counts} margin={{ left: 12, right: 24, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis type="category" dataKey="symptom" height={170} angle={-45} textAnchor="end" tickMargin={12} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={0} />
                    <YAxis type="number" allowDecimals={false} width={48} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} label={{ value: "Recorded entries", angle: -90, position: "insideLeft", fill: "var(--muted-foreground)", fontSize: 11 }} />
                    <Tooltip cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="count" name="Entries" radius={[8, 8, 0, 0]}>{counts.map((c, i) => <Cell key={c.symptom} fill={`var(--chart-${(i % 5) + 1})`} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              </div>
            </figure>
          </div>
          {showSummary && <ul className="space-y-1 text-sm text-muted-foreground">
            {neutralSummaries(inRange).map((s) => <li key={s}>• {s}</li>)}
          </ul>}
          <p className="text-xs text-muted-foreground">Charts only show what you've recorded. They don't predict symptoms or indicate a diagnosis.</p>
        </>
      )}
    </div>
  );
}
