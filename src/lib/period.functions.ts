import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { periodInputSchema, type PeriodEntry } from "./period";
import type { Tables } from "@/integrations/supabase/types";

function map(row: Tables<"period_entries">): PeriodEntry {
  const input = periodInputSchema.parse({ date: row.entry_date, flow: row.flow, pain: row.pain, symptoms: row.symptoms, notes: row.notes, periodStart: row.period_start });
  return { ...input, id: row.id };
}
export const getPeriodEntries = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const entries: PeriodEntry[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await context.supabase.from("period_entries").select("*").eq("user_id", context.userId).order("entry_date", { ascending: false }).range(offset, offset + 999);
    if (error) throw new Error("Your period records couldn't be loaded.");
    entries.push(...data.map(map));
    if (data.length < 1000) break;
  }
  return entries;
});
export const savePeriodEntry = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => periodInputSchema.parse(input)).handler(async ({ data, context }) => {
  const { data: row, error } = await context.supabase.from("period_entries").upsert({ user_id: context.userId, entry_date: data.date, flow: data.flow, pain: data.pain, symptoms: data.symptoms, notes: data.notes, period_start: data.periodStart }, { onConflict: "user_id,entry_date" }).select("*").single();
  if (error) throw new Error("Your period record couldn't be saved. Please try again.");
  return map(row);
});
export const deletePeriodEntry = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const { data: rows, error } = await context.supabase.from("period_entries").delete().eq("id", data.id).eq("user_id", context.userId).select("id");
  if (error || !rows.length) throw new Error("Your period record couldn't be deleted. Please refresh and try again.");
  return { ok: true };
});