import { createFileRoute, useRouter } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { PeriodTracker } from "@/components/PeriodTracker";
import { Button } from "@/components/ui/button";
import { getPeriodEntries, savePeriodEntry, deletePeriodEntry } from "@/lib/period.functions";
import type { PeriodEntry } from "@/lib/period";
import { toast } from "sonner";

const periodQuery = queryOptions({ queryKey: ["my-period-entries"], queryFn: () => getPeriodEntries() });
export const Route = createFileRoute("/_authenticated/period")({
  loader: ({ context }) => context.queryClient.ensureQueryData(periodQuery),
  head: () => ({ meta: [
    { title: "Period Tracker · MenoWise AI" },
    { name: "description", content: "Your private period calendar, daily flow and symptom records, and cycle history." },
    { property: "og:title", content: "Period Tracker · MenoWise AI" },
    { property: "og:description", content: "Your private period calendar, daily flow and symptom records, and cycle history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: PeriodPage,
  pendingComponent: () => <p className="py-8 text-muted-foreground">Loading your period calendar…</p>,
  errorComponent: PeriodError,
  notFoundComponent: () => <p>No period calendar found.</p>,
});
function PeriodError() {
  const router = useRouter();
  return <div role="alert" className="space-y-4"><p>Your period records couldn't be loaded.</p><Button onClick={() => void router.invalidate()}>Try again</Button></div>;
}
function PeriodPage() {
  const { data: entries } = useSuspenseQuery(periodQuery);
  const client = useQueryClient();
  const save = useServerFn(savePeriodEntry);
  const remove = useServerFn(deletePeriodEntry);
  return <PeriodTracker entries={entries} onSave={async (input) => {
    const saved = await save({ data: input });
    client.setQueryData<PeriodEntry[]>(periodQuery.queryKey, (prev) => [saved, ...(prev ?? []).filter((entry) => entry.date !== saved.date)]);
    toast.success("Your daily record is saved.");
  }} onSaveMany={async (inputs) => {
    const saved: PeriodEntry[] = [];
    for (const input of inputs) saved.push(await save({ data: input }));
    client.setQueryData<PeriodEntry[]>(periodQuery.queryKey, (prev) => {
      const dates = new Set(saved.map((entry) => entry.date));
      return [...saved, ...(prev ?? []).filter((entry) => !dates.has(entry.date))];
    });
    toast.success("Your period is saved.");
  }} onDelete={async (id) => {
    await remove({ data: { id } });
    client.setQueryData<PeriodEntry[]>(periodQuery.queryKey, (prev) => (prev ?? []).filter((entry) => entry.id !== id));
    toast.success("Your daily record is deleted.");
  }} />;
}