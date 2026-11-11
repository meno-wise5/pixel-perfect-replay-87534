import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Tables } from "@/integrations/supabase/types";
import { CONTEXT_TAGS, SYMPTOMS, type ContextTag, type Symptom, type SymptomEntry } from "./symptoms";
import { checkinInputSchema, profileInputSchema, questInputSchema, type DailyCheckin, type Mood, type Profile, type QuestCompletion, type QuestName } from "./wellness";
import type { Delivery } from "./delivery";

const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  symptom: z.enum(SYMPTOMS),
  severity: z.number().int().min(0).max(10),
  durationMinutes: z.number().int().min(0).optional(),
  notes: z.string().max(2000).optional(),
  context: z.enum(CONTEXT_TAGS),
});

const deliverySchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("sending") }),
  z.object({
    status: z.literal("delivered"),
    deliveredAt: z.string(),
    findings: z.object({ matched: z.boolean(), summary: z.string() }).optional(),
  }),
  z.object({ status: z.literal("failed"), error: z.string().max(1000) }),
]);

function fail(message: string | undefined): never {
  throw new Error(message || "The database request could not be completed.");
}

function mapEntry(row: Tables<"symptom_entries">): SymptomEntry {
  let delivery: Delivery | undefined;
  if (row.delivery_status === "sending") delivery = { status: "sending" };
  if (row.delivery_status === "failed") delivery = { status: "failed", error: row.delivery_error || "Delivery failed." };
  if (row.delivery_status === "delivered") {
    delivery = {
      status: "delivered",
      deliveredAt: row.delivered_at || row.updated_at,
      findings: row.findings_matched === null ? undefined : { matched: row.findings_matched, summary: row.findings_summary || "" },
    };
  }
  return {
    id: row.id,
    date: row.entry_date,
    symptom: row.symptom as Symptom,
    severity: row.severity,
    durationMinutes: row.duration_minutes ?? undefined,
    notes: row.notes ?? undefined,
    context: row.context as ContextTag,
    createdAt: row.created_at,
    delivery,
  };
}

function mapCheckin(row: Tables<"daily_checkins">): DailyCheckin {
  return {
    id: row.id,
    date: row.entry_date,
    mood: row.mood as Mood,
    sleepQuality: row.sleep_quality,
    energyLevel: row.energy_level,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapQuest(row: Tables<"quest_completions">): QuestCompletion {
  return { id: row.id, questName: row.quest_name as QuestName, completedAt: row.completed_at };
}

export const getMyData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileResult, entriesResult, checkinsResult, questsResult] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase.from("symptom_entries").select("*").eq("user_id", context.userId).order("entry_date", { ascending: false }),
      context.supabase.from("daily_checkins").select("*").eq("user_id", context.userId).order("entry_date", { ascending: false }),
      context.supabase.from("quest_completions").select("*").eq("user_id", context.userId).order("completed_at", { ascending: false }),
    ]);
    if (profileResult.error) fail(profileResult.error.message);
    if (entriesResult.error) fail(entriesResult.error.message);
    if (checkinsResult.error) fail(checkinsResult.error.message);
    if (questsResult.error) fail(questsResult.error.message);
    const profile: Profile | null = profileResult.data ? {
      displayName: profileResult.data.display_name,
      lifeStage: profileResult.data.life_stage as ContextTag | null,
    } : null;
    return {
      profile,
      entries: (entriesResult.data || []).map(mapEntry),
      checkins: (checkinsResult.data || []).map(mapCheckin),
      quests: (questsResult.data || []).map(mapQuest),
    };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, life_stage: data.lifeStage })
      .eq("id", context.userId)
      .select("*")
      .single();
    if (error) fail(error.message);
    return { displayName: row.display_name, lifeStage: row.life_stage as ContextTag | null } satisfies Profile;
  });

export const createSymptomEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => entrySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("symptom_entries")
      .insert({
        user_id: context.userId,
        symptom: data.symptom,
        severity: data.severity,
        entry_date: data.date,
        notes: data.notes || null,
        duration_minutes: data.durationMinutes ?? null,
        context: data.context,
        delivery_status: "sending",
      })
      .select("*")
      .single();
    if (error) fail(error.message);
    return mapEntry(row);
  });

export const updateSymptomEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), entry: entrySchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("symptom_entries")
      .update({
        symptom: data.entry.symptom,
        severity: data.entry.severity,
        entry_date: data.entry.date,
        notes: data.entry.notes || null,
        duration_minutes: data.entry.durationMinutes ?? null,
        context: data.entry.context,
      })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .select("*")
      .single();
    if (error) fail(error.message);
    return mapEntry(row);
  });

export const updateSymptomDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), delivery: deliverySchema }).parse(input))
  .handler(async ({ data, context }) => {
    const delivery = data.delivery;
    const { error } = await context.supabase
      .from("symptom_entries")
      .update({
        delivery_status: delivery.status,
        delivery_error: delivery.status === "failed" ? delivery.error : null,
        delivered_at: delivery.status === "delivered" ? delivery.deliveredAt : null,
        findings_matched: delivery.status === "delivered" ? delivery.findings?.matched ?? null : null,
        findings_summary: delivery.status === "delivered" ? delivery.findings?.summary ?? null : null,
      })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) fail(error.message);
    return { ok: true as const };
  });

export const deleteSymptomEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("symptom_entries")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) fail(error.message);
    return { ok: true as const };
  });

export const saveDailyCheckin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => checkinInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("daily_checkins")
      .upsert({
        user_id: context.userId,
        mood: data.mood,
        sleep_quality: data.sleepQuality,
        energy_level: data.energyLevel,
        notes: data.notes || null,
        entry_date: data.date,
      }, { onConflict: "user_id,entry_date" })
      .select("*")
      .single();
    if (error) fail(error.message);
    return mapCheckin(row);
  });

export const completeWellnessQuest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => questInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("quest_completions")
      .insert({ user_id: context.userId, quest_name: data.questName })
      .select("*")
      .single();
    if (error) fail(error.message);
    return mapQuest(row);
  });
