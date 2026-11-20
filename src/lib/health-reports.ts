import { z } from "zod";

export const REPORT_LIMIT = 10 * 1024 * 1024;
export const REPORT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export const reportEditSchema = z.object({ id: z.string().uuid(), report_category: z.string().trim().max(120), report_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")) });
export function validateReport(file: Pick<File, "name" | "type" | "size">) {
  if (file.size <= 0 || file.size > REPORT_LIMIT) throw new Error("Choose a non-empty file no larger than 10 MB.");
  const extensions: Record<string, RegExp> = { "application/pdf": /\.pdf$/i, "image/jpeg": /\.(jpg|jpeg)$/i, "image/png": /\.png$/i };
  if (!extensions[file.type]?.test(file.name)) throw new Error("Choose a PDF, JPG, JPEG or PNG file.");
}
export function safeReportName(name: string) { return name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(-200); }
export function reportPath(userId: string, id: string, name: string) { return `${userId}/${id}/${safeReportName(name)}`; }
export function summaryText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!content || typeof content !== "object") return "";
  return Object.entries(content).map(([key, value]) => `${key.replaceAll("_", " ")}: ${typeof value === "string" ? value : JSON.stringify(value)}`).join("\n\n");
}