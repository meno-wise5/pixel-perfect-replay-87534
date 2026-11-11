import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, CalendarHeart, ClipboardCheck, History, LayoutDashboard, LogOut, MessageCircleHeart, Milestone, PlusCircle, Flower2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { to: "/journey", label: "My Meno Journey", short: "Journey", icon: Milestone },
  { to: "/track", label: "Track Symptoms", short: "Track", icon: PlusCircle },
  { to: "/check-in", label: "Daily Check-in", short: "Check-in", icon: CalendarHeart },
  { to: "/quests", label: "Wellness Quests", short: "Quests", icon: ClipboardCheck },
  { to: "/history", label: "Symptom History", short: "History", icon: History },
  { to: "/learn", label: "Learn", short: "Learn", icon: BookOpen },
  { to: "/assistant", label: "AI Assistant", short: "Assistant", icon: MessageCircleHeart },
] as const;

const MOBILE_NAV = [NAV[0], NAV[1], NAV[2], NAV[3], NAV[5]];

export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut, dataError, reloadData } = useApp();
  const path = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-5 md:flex">
        <Brand />
        <nav className="mt-8 flex flex-col gap-1" aria-label="Main navigation">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent",
              path === item.to && "bg-sidebar-accent text-sidebar-foreground",
            )}>
              <item.icon className="h-4 w-4" strokeWidth={1.75} />{item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-muted p-4 text-sm">
          <p className="font-semibold">Hi, {session?.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{session?.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">Private account · saved data</p>
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sign out</Button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden">
        <Brand />
        <Button variant="ghost" size="sm" onClick={() => void signOut()} aria-label="Sign out"><LogOut className="h-4 w-4" /> Sign out</Button>
      </header>

      <main className="px-4 pb-28 pt-6 md:ml-64 md:px-10 md:pb-12 md:pt-10">
        <div className="mx-auto max-w-5xl">
          {dataError && <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>Your saved data couldn't be loaded: {dataError}</span>
            <Button variant="outline" size="sm" onClick={() => void reloadData()}>Try again</Button>
          </div>}
          {children}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Mobile navigation">
        {MOBILE_NAV.map((item) => (
          <Link key={item.to} to={item.to} className={cn(
            "flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted-foreground",
            path === item.to && "text-primary",
          )}>
            <item.icon className="h-5 w-5" strokeWidth={1.75} />{item.short}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-plum"><Flower2 className="h-5 w-5" strokeWidth={1.75} /></span>
      <span className="font-display text-lg font-semibold">MenoWise AI</span>
    </div>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return <p className={cn("rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground", className)}>
    MenoWise AI provides health information and symptom tracking. It does not diagnose medical conditions or replace professional medical advice.
  </p>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>{subtitle && <p className="mt-2 max-w-xl text-muted-foreground">{subtitle}</p>}</div>
      {action}
    </div>
  );
}
