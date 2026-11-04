import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { mockAuthProvider, type AuthProvider, type Session } from "./auth";
import { sampleEntries, type EntryInput, type SymptomEntry } from "./symptoms";
import { attemptDelivery } from "./delivery";
import { sendEntryToN8n } from "./n8n.functions";

interface AppState {
  session: Session | null;
  signIn: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  entries: SymptomEntry[];
  addEntry: (e: EntryInput) => void;
  updateEntry: (id: string, e: EntryInput) => void;
  deleteEntry: (id: string) => void;
  clearSamples: () => void;
  retryDelivery: (id: string) => void;
}

// Keep one context instance across hot reloads so providers and consumers always match.
const g = globalThis as typeof globalThis & { __menowiseCtx?: React.Context<AppState | null> };
const Ctx = (g.__menowiseCtx ??= createContext<AppState | null>(null));

// All data lives in React state only — nothing is written to localStorage.
export function AppProvider({ children, auth = mockAuthProvider }: { children: ReactNode; auth?: AuthProvider }) {
  const [session, setSession] = useState<Session | null>(null);
  const [entries, setEntries] = useState<SymptomEntry[]>(() => sampleEntries());
  const send = useServerFn(sendEntryToN8n);
  const inFlight = useRef(new Set<string>());
  const deliver = useCallback(async (entry: SymptomEntry) => {
    if (entry.sample || inFlight.current.has(entry.id)) return;
    inFlight.current.add(entry.id);
    setEntries((prev) => prev.map((e) => e.id === entry.id ? { ...e, delivery: { status: "sending" } } : e));
    const { date, symptom, severity, durationMinutes, notes, context } = entry;
    const delivery = await attemptDelivery(
      { date, symptom, severity, durationMinutes, notes, context },
      session?.email,
      (data) => send({ data }),
    );
    setEntries((prev) => prev.map((e) => e.id === entry.id ? { ...e, delivery } : e));
    inFlight.current.delete(entry.id);
  }, [send, session?.email]);

  const signIn = useCallback(async (email: string) => setSession(await auth.signIn(email)), [auth]);
  const signOut = useCallback(async () => {
    await auth.signOut();
    setSession(null);
    toast("You've been signed out", { description: "Your demo data stays only in this tab until you close it." });
  }, [auth]);

  const value = useMemo<AppState>(
    () => ({
      session,
      signIn,
      signOut,
      entries,
      addEntry: (e) => {
        const entry: SymptomEntry = { ...e, id: crypto.randomUUID(), createdAt: new Date().toISOString(), delivery: { status: "sending" } };
        setEntries((prev) => [...prev, entry]);
        void deliver(entry);
      },
      updateEntry: (id, e) => {
        if (inFlight.current.has(id)) return;
        const previous = entries.find((x) => x.id === id);
        if (!previous) return;
        const updated = { ...previous, ...e };
        setEntries((prev) => prev.map((x) => x.id === id ? updated : x));
        if (!updated.sample) void deliver(updated);
      },
      retryDelivery: (id) => {
        const entry = entries.find((e) => e.id === id);
        if (entry?.delivery?.status === "failed") void deliver(entry);
      },
      deleteEntry: (id) => setEntries((prev) => prev.filter((x) => x.id !== id)),
      clearSamples: () => setEntries((prev) => prev.filter((x) => !x.sample)),
    }),
    [session, signIn, signOut, entries, deliver],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}

export function sortedEntries(entries: SymptomEntry[]) {
  return [...entries].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}
