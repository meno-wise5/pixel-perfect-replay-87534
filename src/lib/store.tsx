import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { mockAuthProvider, type AuthProvider, type Session } from "./auth";
import { sampleEntries, type EntryInput, type SymptomEntry } from "./symptoms";

interface AppState {
  session: Session | null;
  signIn: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  entries: SymptomEntry[];
  addEntry: (e: EntryInput) => void;
  updateEntry: (id: string, e: EntryInput) => void;
  deleteEntry: (id: string) => void;
  clearSamples: () => void;
}

const Ctx = createContext<AppState | null>(null);

// All data lives in React state only — nothing is written to localStorage.
export function AppProvider({ children, auth = mockAuthProvider }: { children: ReactNode; auth?: AuthProvider }) {
  const [session, setSession] = useState<Session | null>(null);
  const [entries, setEntries] = useState<SymptomEntry[]>(() => sampleEntries());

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
      addEntry: (e) =>
        setEntries((prev) => [...prev, { ...e, id: crypto.randomUUID(), createdAt: new Date().toISOString() }]),
      updateEntry: (id, e) => setEntries((prev) => prev.map((x) => (x.id === id ? { ...x, ...e } : x))),
      deleteEntry: (id) => setEntries((prev) => prev.filter((x) => x.id !== id)),
      clearSamples: () => setEntries((prev) => prev.filter((x) => !x.sample)),
    }),
    [session, signIn, signOut, entries],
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
