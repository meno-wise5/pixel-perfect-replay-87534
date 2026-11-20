import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cycleSummary, type PeriodEntry } from "@/lib/period";
import { formatDate, parseDateKey } from "@/lib/symptoms";

export function JourneyPeriodTrends({ entries }: { entries: PeriodEntry[] }) {
  const summary = cycleSummary(entries);
  const data = summary.periods.slice(-6).map((period) => ({
    date: parseDateKey(period.start).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "2-digit" }),
    start: period.start,
    duration: period.duration,
    cycleLength: period.cycleLength,
  }));
  if (!data.length) return <p className="py-8 text-center text-sm text-muted-foreground">Your cycle story can begin whenever you're ready. Record your period information to see your saved trends here.</p>;
  return <div className="space-y-5">
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <p><span className="font-semibold">{summary.periods.length}</span> recorded periods</p>
      {summary.min !== null && <p>Observed cycles: <span className="font-semibold">{summary.min === summary.max ? summary.min : `${summary.min}–${summary.max}`} days</span></p>}
    </div>
    <figure>
      <figcaption className="mb-3 text-sm font-medium">Recorded period duration and cycle length · days</figcaption>
      <div className="h-72" aria-label="Period duration and observed cycle lengths">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ left: -20, right: 8 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
            <Tooltip labelFormatter={(_label, payload) => { const start = payload[0]?.payload?.start; return typeof start === "string" ? formatDate(start) : _label; }} cursor={{ fill: "var(--muted)" }} />
            <Bar dataKey="duration" name="Recorded flow days" fill="var(--coral)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="cycleLength" name="Observed cycle length" fill="var(--teal)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-coral" />Recorded flow days</span><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-teal" />Observed cycle length</span></div>
    </figure>
    {summary.average === null && <p className="text-sm text-muted-foreground">Record another period start to see the time between your periods.</p>}
    <p className="text-xs text-muted-foreground">Only saved consecutive flow days are counted. Cycle lengths need a following recorded start; missing days are not filled in.</p>
  </div>;
}