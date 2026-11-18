// Shape of the n8n "menowise-nutrition-planner" reply and of plan_content saved by that workflow.
export const MEAL_COLUMNS = [
  ["day", "Day"], ["breakfast", "Breakfast"], ["mid_morning_snack", "Mid-morning snack"],
  ["lunch", "Lunch"], ["evening_snack", "Evening snack"], ["dinner", "Dinner"],
] as const;
export type MealRow = Record<(typeof MEAL_COLUMNS)[number][0], string>;
export type MealPlanView = { rows: MealRow[]; review_note: string; disclaimer: string };
export type PlanSuccess = { ok: true; request_id: string; plan_id: string; duplicate: boolean; review_status: string } & MealPlanView;
export type PlanFailure = { ok: false; error_code: string; message: string };
export type PlanResponse = PlanSuccess | PlanFailure;
export type ErrorAction = "signin" | "questionnaire" | "account" | "retry";

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function readMealPlan(content: unknown): MealPlanView {
  const c = obj(content);
  const list = Array.isArray(c["meal_plan"]) ? c["meal_plan"] : [];
  const rows = list.map(item => {
    const o = obj(item);
    return Object.fromEntries(MEAL_COLUMNS.map(([key]) => [key, str(o[key])])) as MealRow;
  });
  return { rows, review_note: str(c["review_note"]), disclaimer: str(c["disclaimer"]) };
}

export const needsReview = (cell: string) => /needs dietitian review/i.test(cell);

export function errorAction(code: string): ErrorAction {
  if (["missing_token", "invalid_token", "token_rejected"].includes(code)) return "signin";
  if (code === "preferences_not_found") return "questionnaire";
  if (["user_mismatch", "ownership_mismatch"].includes(code)) return "account";
  return "retry";
}

export function parsePlanReply(status: number, body: unknown): PlanResponse {
  const b = obj(body);
  if (status >= 200 && status < 300 && b["status"] !== "error") {
    return { ok: true, request_id: str(b["request_id"]), plan_id: str(b["plan_id"]), duplicate: b["duplicate"] === true,
      review_status: str(b["review_status"]) || "Pending", ...readMealPlan(b) };
  }
  return { ok: false, error_code: str(b["error_code"]) || `http_${status}`,
    message: str(b["message"]) || "Your meal plan could not be created at that moment. Please try again." };
}
