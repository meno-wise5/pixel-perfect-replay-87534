import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabaseAuthProvider, type AuthProvider, type Session, type SignUpInput } from "./auth";
import type { EntryInput, SymptomEntry } from "./symptoms";
import { attemptDelivery, type Delivery } from "./delivery";
import { sendEntryToN8n } from "./n8n.functions";
import { completeWellnessQuest, createSymptomEntry, deleteSymptomEntry, getMyData, saveDailyCheckin, updateMyProfile, updateSymptomDelivery, updateSymptomEntry } from "./data.functions";
import type { DailyCheckin, Profile, QuestCompletion, QuestName } from "./wellness";

interface AppState {
  session: Session | null;
  authReady: boolean;
  profile: Profile | null;
  dataLoading: boolean;
  dataError: string | null;
  reloadData: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateProfile: (displayName: string, lifeStage: Profile["lifeStage"]) => Promise<void>;
  entries: SymptomEntry[];
  addEntry: (entry: EntryInput) => Promise<SymptomEntry>;
  updateEntry: (id: string, entry: EntryInput) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  retryDelivery: (id: string) => void;
  checkins: DailyCheckin[];
  saveCheckin: (entry: Omit<DailyCheckin, "id" | "createdAt">) => Promise<void>;
  quests: QuestCompletion[];
  completeQuest: (questName: QuestName) => Promise<void>;
}

// Keep one context instance across hot reloads so providers and consumers always match.
const g = globalThis as typeof globalThis & { __menowiseCtx?: React.Context<AppState | null> };
const Ctx = (g.__menowiseCtx ??= createContext<AppState | null>(null));

export function AppProvider({ children, identity, authReady, auth = supabaseAuthProvider }: {
  children: ReactNode;
  identity: Session | null;
  authReady: boolean;
  auth?: AuthProvider;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [entries, setEntries] = useState<SymptomEntry[]>([]);
  const [checkins, setCheckins] = useState<DailyCheckin[]>([]);
  const [quests, setQuests] = useState<QuestCompletion[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const inFlight = useRef(new Set<string>());
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const send = useServerFn(sendEntryToN8n);
  const fetchData = useServerFn(getMyData);
  const createEntryRequest = useServerFn(createSymptomEntry);
  const updateEntryRequest = useServerFn(updateSymptomEntry);
  const deleteEntryRequest = useServerFn(deleteSymptomEntry);
  const updateDeliveryRequest = useServerFn(updateSymptomDelivery);
  const saveCheckinRequest = useServerFn(saveDailyCheckin);
  const completeQuestRequest = useServerFn(completeWellnessQuest);
  const updateProfileRequest = useServerFn(updateMyProfile);
  const userId = identity?.id;

  const reloadData = useCallback(async () => {
    if (!userId) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const data = await fetchData();
      setProfile(data.profile);
      setEntries(data.entries);
      setCheckins(data.checkins);
      setQuests(data.quests);
    } catch (error) {
      setDataError(error instanceof Error ? error.message : "Your saved data could not be loaded.");
    } finally {
      setDataLoading(false);
    }
  }, [fetchData, userId]);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setEntries([]);
      setCheckins([]);
      setQuests([]);
      setDataError(null);
      setDataLoading(false);
      return;
    }
    void reloadData();
  }, [userId, reloadData]);

  const persistDelivery = useCallback(async (id: string, delivery: Delivery) => {
    try {
      await updateDeliveryRequest({ data: { id, delivery } });
    } catch (error) {
      toast.error("Delivery status couldn't be saved", { description: error instanceof Error ? error.message : "Please refresh and try again." });
    }
  }, [updateDeliveryRequest]);

  const deliver = useCallback(async (entry: SymptomEntry) => {
    if (inFlight.current.has(entry.id)) return;
    inFlight.current.add(entry.id);
    const sending: Delivery = { status: "sending" };
    setEntries((prev) => prev.map((item) => item.id === entry.id ? { ...item, delivery: sending } : item));
    await persistDelivery(entry.id, sending);
    const { date, symptom, severity, durationMinutes, notes, context } = entry;
    const delivery = await attemptDelivery(
      { date, symptom, severity, durationMinutes, notes, context },
      (data) => send({ data }),
    );
    setEntries((prev) => prev.map((item) => item.id === entry.id ? { ...item, delivery } : item));
    await persistDelivery(entry.id, delivery);
    inFlight.current.delete(entry.id);
  }, [persistDelivery, send]);

  const session = useMemo<Session | null>(() => identity ? {
    ...identity,
    displayName: profile?.displayName || identity.displayName,
  } : null, [identity, profile]);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await auth.signOut();
    setProfile(null);
    setEntries([]);
    setCheckins([]);
    setQuests([]);
    navigate({ to: "/auth", replace: true });
    toast("You've been signed out", { description: "Your saved information will be here when you sign in again." });
  }, [auth, navigate, queryClient]);

  const value = useMemo<AppState>(() => ({
    session,
    authReady,
    profile,
    dataLoading,
    dataError,
    reloadData,
    signIn: (email, password) => auth.signIn(email, password),
    signUp: (input) => auth.signUp(input),
    signOut,
    requestPasswordReset: (email) => auth.requestPasswordReset(email),
    updatePassword: (password) => auth.updatePassword(password),
    updateProfile: async (displayName, lifeStage) => {
      if (!lifeStage) throw new Error("Please choose a journey stage.");
      const updated = await updateProfileRequest({ data: { displayName, lifeStage } });
      setProfile(updated);
    },
    entries,
    addEntry: async (input) => {
      const entry = await createEntryRequest({ data: input });
      setEntries((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
      void deliver(entry);
      return entry;
    },
    updateEntry: async (id, input) => {
      if (inFlight.current.has(id)) throw new Error("Please wait for the current n8n delivery to finish.");
      const updated = await updateEntryRequest({ data: { id, entry: input } });
      setEntries((prev) => prev.map((item) => item.id === id ? updated : item));
      void deliver(updated);
    },
    deleteEntry: async (id) => {
      await deleteEntryRequest({ data: { id } });
      setEntries((prev) => prev.filter((item) => item.id !== id));
    },
    retryDelivery: (id) => {
      const entry = entries.find((item) => item.id === id);
      if (entry?.delivery?.status === "failed") void deliver(entry);
    },
    checkins,
    saveCheckin: async (input) => {
      const saved = await saveCheckinRequest({ data: input });
      setCheckins((prev) => [saved, ...prev.filter((item) => item.date !== saved.date)]);
    },
    quests,
    completeQuest: async (questName) => {
      const completed = await completeQuestRequest({ data: { questName } });
      setQuests((prev) => [completed, ...prev]);
    },
  }), [session, authReady, profile, dataLoading, dataError, reloadData, auth, signOut, updateProfileRequest, entries, createEntryRequest, deliver, updateEntryRequest, deleteEntryRequest, checkins, saveCheckinRequest, quests, completeQuestRequest]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

export function sortedEntries(entries: SymptomEntry[]) {
  return [...entries].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}
