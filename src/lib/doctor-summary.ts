// Parses the n8n Doctor-Visit Summary reply. The summary text is shown exactly as received.
export type ModuleStatus = { status: string; records: number };
export type SummaryOk = {
  ok: true; status: "ok" | "limited"; start_date: string; end_date: string;
  summary: string; module_status: Record<string, ModuleStatus>; generated_at: string; summary_id: string; created_at: string;
};
export type SummaryFail = { ok: false; httpStatus: number; error_code: string; message: string };
export type SummaryResponse = SummaryOk | SummaryFail;

const AUTH_CODES = ["missing_token", "invalid_token", "token_rejected"];

export function parseSummaryReply(httpStatus: number, body: unknown): SummaryResponse {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  if (b["status"] === "save_failed" || b["error_code"] === "save_failed") {
    return { ok: false, httpStatus: httpStatus >= 400 ? httpStatus : 500, error_code: "save_failed",
      message: "Your summary was prepared but could not be saved, so it isn't shown. Please try again." };
  }
  if (httpStatus === 200 && (b["status"] === "ok" || b["status"] === "limited") && str(b["summary"])) {
    const raw = (b["module_status"] && typeof b["module_status"] === "object" ? b["module_status"] : {}) as Record<string, unknown>;
    const module_status: Record<string, ModuleStatus> = {};
    for (const [k, v] of Object.entries(raw)) {
      const m = (v ?? {}) as Record<string, unknown>;
      module_status[k] = { status: str(m["status"]), records: typeof m["records"] === "number" ? m["records"] : 0 };
    }
    return { ok: true, status: b["status"] as "ok" | "limited", start_date: str(b["start_date"]), end_date: str(b["end_date"]),
      summary: str(b["summary"]), module_status, generated_at: str(b["generated_at"]) || str(b["created_at"]) || new Date().toISOString(),
      summary_id: str(b["summary_id"]), created_at: str(b["created_at"]) };
  }
  const status = httpStatus === 200 ? 502 : httpStatus;
  return { ok: false, httpStatus: status, error_code: str(b["error_code"]) || (status === 401 ? "invalid_token" : "workflow_error"),
    message: str(b["message"]) || "The summary could not be prepared. Please try again." };
}

export type FailAction = "refresh" | "period" | "signout" | "retry";
export function failAction(f: SummaryFail): FailAction {
  if (f.httpStatus === 401 || AUTH_CODES.includes(f.error_code)) return "refresh";
  if (f.httpStatus === 400 || f.error_code === "invalid_period") return "period";
  if (f.httpStatus === 403 || f.error_code === "user_mismatch") return "signout";
  return "retry";
}

const LABELS: Record<string, [string, string]> = {
  "Symptom Log": ["symptom log", "symptom logs"],
  "Daily Check-in": ["check-in", "check-ins"],
  "Period Tracker": ["period entry", "period entries"],
  "Wellness Quests": ["wellness activity", "wellness activities"],
};
export function basedOnLine(mods: Record<string, ModuleStatus>): string {
  const parts = Object.entries(mods).filter(([, m]) => m.status === "ok" && m.records > 0)
    .map(([k, m]) => { const l = LABELS[k] ?? [k, k]; return `${m.records} ${m.records === 1 ? l[0] : l[1]}`; });
  return parts.length ? `Based on ${parts.join(", ")}` : "";
}

export function validRange(start: string, end: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end) && start <= end;
}
