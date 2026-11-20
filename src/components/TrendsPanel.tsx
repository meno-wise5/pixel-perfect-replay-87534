import { useState } from "react";
import { Bar, BarChart, Cell, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { countBySymptom, filterByDays, neutralSummaries, parseDateKey, type SymptomEntry } from "@/lib/symptoms";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function TrendsPanel({ entries, compact = false, showSummary = true, stacked = false }: { entries: SymptomEntry[]; compact?: boolean; showSummary?: boolean; stacked?: boolean }) {
  const [days, setDays] = useState<7 | 30>(30);
  const inRange = filterByDays(entries, days).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const counts = countBySymptom(inRange).map((c) => ({ ...c, label: c.symptom.replace("Joint and muscular pain", "Joint/muscle") }));
  const line = inRange.map((e) => ({
    label: parseDateKey(e.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    severity: e.severity,
    symptom: e.symptom,
  }));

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
          <div className={cn("grid gap-6", !compact && !stacked && "lg:grid-cols-2")}>
            <figure>
              <figcaption className="mb-2 text-sm font-medium">Entries per symptom</figcaption>
              <div className="h-96">
                <ResponsiveContainer>
                  <BarChart data={counts} layout="vertical" margin={{ left: 0, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <YAxis type="category" dataKey="label" width={130} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={0} />
                    <Tooltip cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="count" name="Entries" radius={[0, 8, 8, 0]}>{counts.map((c, i) => <Cell key={c.symptom} fill={`var(--chart-${(i % 5) + 1})`} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </figure>
            {!compact && (
              <figure>
                <figcaption className="mb-2 text-sm font-medium">Severity of each recorded entry</figcaption>
                <div className="h-56">
                  <ResponsiveContainer>
                    <LineChart data={line} margin={{ left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                      <Tooltip formatter={(v, _n, p) => [`${v} / 10`, p.payload.symptom]} />
                      <Line type="linear" dataKey="severity" stroke="var(--lavender)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--coral)", stroke: "var(--card)" }} connectNulls={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </figure>
            )}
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
