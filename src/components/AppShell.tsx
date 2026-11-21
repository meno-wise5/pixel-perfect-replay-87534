import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, Flower2, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNavigation } from "@/components/SidebarNavigation";
import { useApp } from "@/lib/store";
import { AskMeno } from "@/components/AskMeno";
import { BackButton } from "@/components/BackButton";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut, dataError, reloadData } = useApp();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const profile = <div className="mt-auto border-t border-sidebar-border pt-4 text-base">
    <p className="truncate font-semibold">Hi, {session?.displayName}</p>
    <p className="truncate text-sm text-muted-foreground">{session?.email}</p>
    <p className="mt-1 text-sm text-muted-foreground">Private account · saved data</p>
    <Button variant="outline" size="sm" className="mt-3 w-full text-base" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sign out</Button>
  </div>;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-5 md:flex">
        <Link to="/dashboard" aria-label="MenoWise AI dashboard"><Brand /></Link>
        <div className="mt-8"><SidebarNavigation path={path} /></div>
        <div className="mb-6 mt-4"><AskMeno variant="sidebar" /></div>
        {profile}
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/dashboard" aria-label="MenoWise AI dashboard"><Brand /></Link>
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open navigation"><Menu className="h-5 w-5" /></Button></SheetTrigger>
          <SheetContent side="left" aria-describedby={undefined} className="flex w-[min(20rem,90vw)] flex-col overflow-y-auto bg-sidebar p-5">
            <SheetTitle className="sr-only">MenoWise AI navigation</SheetTitle>
            <Link to="/dashboard" onClick={() => setDrawerOpen(false)} aria-label="MenoWise AI dashboard"><Brand /></Link>
            <div className="mt-6"><SidebarNavigation path={path} onNavigate={() => setDrawerOpen(false)} /></div>
            <div className="mb-6 mt-4"><AskMeno variant="sidebar" /></div>
            {profile}
          </SheetContent>
        </Sheet>
      </header>

      <main className="px-4 pb-[calc(9rem+var(--ask-panel-h,0px))] pt-6 md:ml-64 md:px-10 md:pb-[calc(6rem+var(--ask-panel-h,0px))] md:pt-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-4"><BackButton /></div>
          {dataError && <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>Your saved data couldn't be loaded: {dataError}</span>
            <Button variant="outline" size="sm" onClick={() => void reloadData()}>Try again</Button>
          </div>}
          {children}
        </div>
      </main>

    </div>
  );
}

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("flex items-center justify-center rounded-full bg-brand-gradient text-primary-foreground shadow-soft", large ? "h-12 w-12" : "h-9 w-9")}><Flower2 className={large ? "h-7 w-7" : "h-5 w-5"} strokeWidth={1.75} /></span>
      <span className={cn("font-display font-semibold", large ? "text-4xl tracking-tight sm:text-5xl" : "text-lg")}>MenoWise AI</span>
    </div>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return <p className={cn("rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground", className)}>
    MenoWise AI provides health information and symptom tracking. It does not diagnose medical conditions or replace professional medical advice.
  </p>;
}

export type PageTone = "dashboard" | "journey" | "track" | "checkin" | "quests" | "companion";
const TONES: Record<PageTone, string> = {
  dashboard: "bg-tone-dashboard", journey: "bg-tone-journey", track: "bg-tone-track", checkin: "bg-tone-checkin",
  quests: "bg-tone-quests", companion: "bg-tone-companion",
};

export function PageHeader({ title, subtitle, action, tone = "dashboard" }: { title: string; subtitle?: string; action?: ReactNode; tone?: PageTone }) {
  return (
    <div className={cn("relative mb-8 flex flex-col gap-4 overflow-hidden rounded-3xl p-6 shadow-soft sm:flex-row sm:items-end sm:justify-between md:p-8", TONES[tone])}>
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-card/40" />
      <span aria-hidden className="pointer-events-none absolute -bottom-12 right-24 h-28 w-28 rounded-full bg-card/30" />
      <div className="relative"><h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>{subtitle && <p className="mt-2 max-w-xl text-muted-foreground">{subtitle}</p>}</div>
      {action && <div className="relative">{action}</div>}
    </div>
  );
}
