import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarHeart, ClipboardCheck, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { TrendsPanel } from "@/components/TrendsPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/lib/store";
import { CONTEXT_TAGS, formatDate, type ContextTag } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/journey")({
  head: () => ({ meta: [
    { title: "My Meno Journey · MenoWise AI" },
    { name: "description", content: "Review your actual saved symptoms, daily check-ins, and wellness activities." },
    { property: "og:title", content: "My Meno Journey · MenoWise AI" },
    { property: "og:description", content: "Review your actual saved symptoms, daily check-ins, and wellness activities." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: MyMenoJourney,
});

function MyMenoJourney() {
  const { profile, entries, checkins, quests, updateProfile, dataLoading } = useApp();
  const [displayName, setDisplayName] = useState("");
  const [lifeStage, setLifeStage] = useState<ContextTag>("Not sure");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || "");
    setLifeStage(profile?.lifeStage || "Not sure");
  }, [profile]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!displayName.trim()) {
      toast.error("Please enter a display name.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile(displayName.trim(), lifeStage);
      toast.success("Your profile has been updated");
    } catch (error) {
      toast.error("Profile couldn't be saved", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return <>
    <PageHeader tone="journey" title="My Meno Journey" subtitle="A private view of the information you have actually saved, all in one place." action={<Button asChild><Link to="/track"><PlusCircle className="h-4 w-4" /> Add symptom</Link></Button>} />
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <Stat icon={<PlusCircle className="h-5 w-5" />} value={entries.length} label="Saved symptoms" to="/history" />
      <Stat icon={<CalendarHeart className="h-5 w-5" />} value={checkins.length} label="Daily check-ins" to="/check-in" />
      <Stat icon={<ClipboardCheck className="h-5 w-5" />} value={quests.length} label="Wellness activities" to="/quests" />
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl bg-card p-6 shadow-soft lg:col-span-2"><h2 className="mb-4 text-xl font-semibold">Symptom trends</h2><TrendsPanel entries={entries} /></section>
      <section className="rounded-3xl bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Your profile</h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-4">
          <div className="space-y-2"><Label htmlFor="journey-name">Display name</Label><Input id="journey-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} disabled={dataLoading} /></div>
          <div className="space-y-2"><Label>Journey stage</Label><Select value={lifeStage} onValueChange={(value) => setLifeStage(value as ContextTag)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CONTEXT_TAGS.map((stage) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent></Select></div>
          <Button type="submit" disabled={saving || dataLoading}>{saving ? "Saving…" : "Save profile"}</Button>
        </form>
      </section>
      <section className="rounded-3xl bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Recent daily check-ins</h2>
        {checkins.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No daily check-ins saved yet.</p> : <ul className="mt-3 divide-y divide-border">{checkins.slice(0, 4).map((item) => <li key={item.id} className="py-3 text-sm"><p className="font-medium">{formatDate(item.date)}</p><p className="text-muted-foreground">{item.mood} · Sleep {item.sleepQuality}/5 · Energy {item.energyLevel}/5</p></li>)}</ul>}
        <Link to="/check-in" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">Open daily check-in <ArrowRight className="h-4 w-4" /></Link>
      </section>
      <section className="rounded-3xl bg-card p-6 shadow-soft lg:col-span-2">
        <h2 className="text-xl font-semibold">Recent wellness activities</h2>
        {quests.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No wellness activities recorded yet.</p> : <ul className="mt-3 grid gap-3 sm:grid-cols-2">{quests.slice(0, 6).map((item) => <li key={item.id} className="rounded-2xl bg-muted p-4 text-sm"><p className="font-medium">{item.questName}</p><p className="mt-1 text-muted-foreground">{new Date(item.completedAt).toLocaleString()}</p></li>)}</ul>}
        <Link to="/quests" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">View wellness quests <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </div>
  </>;
}

function Stat({ icon, value, label, to }: { icon: React.ReactNode; value: number; label: string; to: "/history" | "/check-in" | "/quests" }) {
  return <Link to={to} className="lift-card flex items-center gap-4 rounded-3xl bg-card p-5 shadow-soft"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-tone-journey text-berry">{icon}</span><span><span className="block text-2xl font-semibold">{value}</span><span className="text-sm text-muted-foreground">{label}</span></span></Link>;
}
