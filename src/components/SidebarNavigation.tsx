import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Flower2, HeartPulse, Files, House } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const GROUPS = [
  { id: "health", label: "My Health", icon: HeartPulse, paths: ["/journey", "/track", "/check-in", "/period", "/history", "/symptoms"], items: [
    { label: "My Meno Journey", to: "/journey" },
    { label: "Track Symptoms", to: "/track" },
    { label: "Daily Check-in", to: "/check-in" },
    { label: "Period Calendar", to: "/period" },
  ] },
  { id: "wellness", label: "My Wellness", icon: Flower2, paths: ["/nutrition", "/quests"], items: [
    { label: "My Nutrition", to: "/nutrition" },
    { label: "Symptom Management Quests" },
    { label: "My Wellness Quests", to: "/quests" },
  ] },
  { id: "records", label: "Health Records", icon: Files, paths: ["/doctor-summary", "/reports", "/wellness-summary"], items: [
    { label: "My Health Reports", to: "/reports" },
    { label: "Doctor-Visit Summary", to: "/doctor-summary" },
    { label: "Wellness Summary", to: "/wellness-summary" },
  ] },
] as const;

export function SidebarNavigation({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  useEffect(() => { setExpanded({}); }, [path]);
  return <nav className="flex flex-col gap-2" aria-label="Main navigation">
    <Button asChild variant="ghost" className="h-12 w-full justify-start gap-3 rounded-xl px-3 text-sidebar-foreground hover:bg-sidebar-accent">
      <Link to="/welcome" onClick={onNavigate} aria-current={path === "/welcome" ? "page" : undefined}>
        <House className="h-5 w-5 shrink-0" strokeWidth={1.75} /> Home
      </Link>
    </Button>
    {GROUPS.map((group) => {
      const active = group.paths.some((destination) => destination === path);
      const open = expanded[group.id] ?? active;
      return <div key={group.id}>
        <Button variant="ghost" aria-expanded={open} aria-controls={`navigation-${group.id}`}
          onClick={() => setExpanded((previous) => ({ ...previous, [group.id]: !open }))}
          className={cn("h-12 w-full justify-start gap-3 rounded-xl px-3 text-sidebar-foreground hover:bg-sidebar-accent", active && "bg-secondary text-secondary-foreground")}>
          <group.icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 text-left">{group.label}</span>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        <div id={`navigation-${group.id}`} inert={!open} aria-hidden={!open}
          className={cn("grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="min-h-0 overflow-hidden">
            <ul className="ml-5 space-y-1 border-l border-border py-2 pl-3">
              {group.items.map((item) => <li key={item.label}>
                {"to" in item ? <Link to={item.to} onClick={onNavigate} aria-current={path === item.to ? "page" : undefined}
                  className={cn("block rounded-lg px-3 py-2 text-sm leading-snug text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent", path === item.to && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground")}>{item.label}</Link>
                  : <span aria-disabled="true" className="block px-3 py-2 text-sm leading-snug text-muted-foreground">{item.label}<span className="mt-0.5 block text-[11px]">Coming soon</span></span>}
              </li>)}
            </ul>
          </div>
        </div>
      </div>;
    })}
  </nav>;
}