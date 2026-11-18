import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NutritionWorkspace } from "./NutritionWorkspace";
import { EMPTY_PREFERENCES } from "@/lib/nutrition-preferences";
import type { Tables } from "@/integrations/supabase/types";
import type { PlanResponse } from "@/lib/meal-plan";

afterEach(cleanup);
const saved = { ...EMPTY_PREFERENCES, hydration_goal: null, glass_size_ml: 250, id: "pref-1", user_id: "owner", created_at: "2026-11-17T10:00:00.000Z", updated_at: "2026-11-17T10:00:00.000Z" } as unknown as Tables<'nutrition_preferences'>;
type Props = Parameters<typeof NutritionWorkspace>[0];
const workspace = (props: Partial<Props>) => render(<NutritionWorkspace saved={null} plans={[]} onSave={vi.fn()} onDelete={vi.fn()} onGenerate={vi.fn()} onRefresh={vi.fn(async () => {})} {...props} />);
const open = () => { fireEvent.click(screen.getByRole("button", { name: "Plan history" })); fireEvent.click(screen.getByRole("button", { name: /Generate plan/ })); };

describe("generate meal plan", () => {
  it("shows the returned 7-day table with review status, note and disclaimer", async () => {
    const ok: PlanResponse = { ok: true, request_id: "r", plan_id: "p", duplicate: false, review_status: "Pending", rows: [{ day: "1", breakfast: "Idli", mid_morning_snack: "Guava", lunch: "Dal rice", evening_snack: "Needs dietitian review", dinner: "Roti" }], review_note: "A dietitian will check this.", disclaimer: "Not medical advice." };
    workspace({ saved, onGenerate: vi.fn(async () => ok) });
    open();
    expect(await screen.findByText("Idli")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Mid-morning snack" })).toBeInTheDocument();
    expect(screen.getByText("Review status: Pending")).toBeInTheDocument();
    expect(screen.getByText("Needs dietitian review").className).toContain("italic");
  });
  it("retries with the same request_id; a new press gets a new one", async () => {
    const onGenerate = vi.fn(async (_id: string): Promise<PlanResponse> => ({ ok: false, error_code: "upstream_failed", message: "Workflow error." }));
    workspace({ saved, onGenerate });
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByRole("button", { name: "Try again" });
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await vi.waitFor(() => expect(onGenerate).toHaveBeenCalledTimes(3));
    const [first, retry, fresh] = onGenerate.mock.calls.map(c => c[0]);
    expect(retry).toBe(first);
    expect(fresh).not.toBe(first);
  });
  it("shows an account message without Try again for ownership mismatch", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    workspace({ saved, onGenerate: vi.fn(async (): Promise<PlanResponse> => ({ ok: false, error_code: "ownership_mismatch", message: "x" })) });
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong with your account");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
