import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { reportEditSchema, reportPath, safeReportName, validateReport } from "./health-reports";

const idSchema = z.object({ id: z.string().uuid() });
export const listHealthRecords = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [reports, doctors, summaries] = await Promise.all([
    context.supabase.from("health_reports").select("*").eq("user_id", context.userId).order("created_at", { ascending: false }),
    context.supabase.from("doctor_visit_summaries").select("*").eq("user_id", context.userId).order("created_at", { ascending: false }),
    context.supabase.from("wellness_summaries").select("*").eq("user_id", context.userId).order("created_at", { ascending: false }),
  ]);
  for (const result of [reports, doctors, summaries]) if (result.error) throw new Error("Your health records could not be loaded. Please try again.");
  return { reports: reports.data ?? [], doctors: doctors.data ?? [], summaries: summaries.data ?? [] };
});

export const uploadHealthReport = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => { if (!(input instanceof FormData)) throw new Error("Choose a report to upload."); return input; })
  .handler(async ({ data, context }) => {
    const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Choose a report to upload.");
    validateReport(file);
    const id = crypto.randomUUID();
    const name = safeReportName(file.name);
    const path = reportPath(context.userId, id, name);
    const edit = reportEditSchema.parse({ id, report_category: data.get("report_category") ?? "", report_date: data.get("report_date") ?? "" });
    // Magic bytes reject files renamed to a supported extension.
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const signatureOk = file.type === "application/pdf" ? new TextDecoder().decode(bytes).startsWith("%PDF-")
      : file.type === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : [137,80,78,71,13,10,26,10].every((byte, i) => bytes[i] === byte);
    if (!signatureOk) throw new Error("This file does not match its PDF or image format.");
    const bucket = context.supabase.storage.from("health-reports");
    const uploaded = await bucket.upload(path, file, { contentType: file.type, upsert: false });
    if (uploaded.error) throw new Error("Your report could not be uploaded. Please try again.");
    const saved = await context.supabase.from("health_reports").insert({ id, user_id: context.userId, file_name: name, file_path: path, file_type: file.type, file_size: file.size, report_category: edit.report_category || null, report_date: edit.report_date || null });
    if (saved.error) {
      const cleanup = await bucket.remove([path]);
      throw new Error(cleanup.error ? "Report details could not be saved and file cleanup failed. Please retry uploading; an incomplete private file may remain." : "Report details could not be saved. The incomplete upload was removed; please try again.");
    }
    return { id };
  });

export const editHealthReport = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => reportEditSchema.parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("health_reports").update({ report_category: data.report_category || null, report_date: data.report_date || null }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (result.error) throw new Error("Report details could not be saved.");
    return { ok: true };
  });

export const reportAccess = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => idSchema.extend({ download: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const row = await context.supabase.from("health_reports").select("file_path,file_name").eq("id", data.id).eq("user_id", context.userId).single();
    if (row.error || !row.data) throw new Error("Report not found.");
    const signed = await context.supabase.storage.from("health-reports").createSignedUrl(row.data.file_path, 60, data.download ? { download: row.data.file_name } : {});
    if (signed.error) throw new Error("Your report could not be opened.");
    // Storage must remain on the browser-reachable origin in previews too.
    const url = new URL(signed.data.signedUrl);
    const browserOrigin = new URL(import.meta.env['VITE_SUPABASE_URL']);
    return { url: `${browserOrigin.origin}${url.pathname}${url.search}` };
  });

export const deleteHealthReport = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const row = await context.supabase.from("health_reports").select("file_path").eq("id", data.id).eq("user_id", context.userId).single();
    if (row.error || !row.data) throw new Error("Report not found.");
    const removed = await context.supabase.storage.from("health-reports").remove([row.data.file_path]);
    if (removed.error) throw new Error("Your file could not be deleted. Please retry.");
    const deleted = await context.supabase.from("health_reports").delete().eq("id", data.id).eq("user_id", context.userId);
    if (deleted.error) throw new Error("The file was removed but its list entry remains. Please retry deleting it.");
    return { ok: true };
  });