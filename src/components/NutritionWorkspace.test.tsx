import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useRef, useState } from "react";
import { NutritionWorkspace } from "./NutritionWorkspace";
import { EMPTY_PREFERENCES } from "@/lib/nutrition-preferences";
import type { Tables } from "@/integrations/supabase/types";

afterEach(cleanup);
const saved = { ...EMPTY_PREFERENCES, hydration_goal: null, glass_size_ml: 250, id: "pref-1", user_id: "owner", created_at: "2026-11-17T10:00:00.000Z", updated_at: "2026-11-17T10:00:00.000Z" } as unknown as Tables<'nutrition_preferences'>;
type Plan = Parameters<typeof NutritionWorkspace>[0]["plans"][number];
const before: Plan = { id: "plan-1", preference_id: "pref-1", review_status: "Approved", created_at: "2026-11-17T11:00:00.000Z", updated_at: "2026-11-17T11:00:00.000Z", plan_content: { days: [{ day: "Monday", meals: [{ slot: "Breakfast", food: "Idli" }] }] }, source_references: ["RS01"] } as unknown as Plan;
const arrival: Plan = { id: "plan-new", preference_id: "pref-1", review_status: "Approved", created_at: "2026-11-17T11:30:00.000Z", updated_at: "2026-11-17T11:30:00.000Z", plan_content: { days: [{ day: "Tuesday", meals: [{ slot: "Lunch", food: "Roti with dal" }] }] }, source_references: ["RS03"] } as unknown as Plan;

const workspace = (props: Partial<Parameters<typeof NutritionWorkspace>[0]>) => render(<NutritionWorkspace
  saved={null} plans={[]} onSave={vi.fn()} onDelete={vi.fn()} onGenerate={vi.fn(async () => ({ ok: true }))} onRefresh={vi.fn(async () => {})}
  {...props} />);

function WaitingForPlan() {
  const [plans, setPlans] = useState<Plan[]>([before]);
  const calls = useRef(0);
  const asked = useRef("");
  return <NutritionWorkspace saved={saved} plans={plans} planPollMs={50} onSave={vi.fn()} onDelete={vi.fn()}
    onGenerate={async id => { asked.current = id; return { ok: true as const }; }}
    onRefresh={async () => {
      calls.current += 1;
      // A plan for some other request must not be announced as this one.
      if (calls.current === 1) setPlans(list => [{ ...arrival, id: "other", plan_content: { request_id: "someone-else" } } as unknown as Plan, ...list]);
      if (calls.current === 3) setPlans(list => [{ ...arrival, plan_content: { request_id: asked.current, note: "Roti with dal" } } as unknown as Plan, ...list]);
    }} />;
}

describe("nutrition plan requests", () => {
  it("asks for saved preferences before offering a plan", () => {
    workspace({});
    fireEvent.click(screen.getByRole("button", { name: "Plan history" }));
    expect(screen.getByText("Save your food preferences first, then generate a plan.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Generate plan/ })).toBeDisabled();
  });
  it("shows a friendly message when the plan request fails", async () => {
    const onGenerate = vi.fn(async () => ({ ok: false as const, message: "Your meal plan could not be generated at that moment. Please try again." }));
    workspace({ saved, onGenerate });
    fireEvent.click(screen.getByRole("button", { name: "Plan history" }));
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your meal plan could not be generated at that moment");
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });
  it("retries with the same request_id and a new press gets a new one", async () => {
    const onGenerate = vi.fn(async (_id: string) => ({ ok: false as const, message: "Workflow error." }));
    workspace({ saved, onGenerate });
    fireEvent.click(screen.getByRole("button", { name: "Plan history" }));
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByRole("button", { name: "Try again" });
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await screen.findByRole("button", { name: "Try again" });
    await vi.waitFor(() => expect(onGenerate).toHaveBeenCalledTimes(3));
    const [first, retry, fresh] = onGenerate.mock.calls.map(call => call[0]);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(retry).toBe(first);
    expect(fresh).not.toBe(first);
  });
  it("shows the plan content a workflow stored, and nothing it did not store", async () => {
    workspace({ saved, plans: [before] });
    fireEvent.click(screen.getByRole("button", { name: "Plan history" }));
    fireEvent.click(screen.getByText("Monday"));
    expect(screen.getByText("Idli")).toBeInTheDocument();
    expect(screen.getByText("RS01")).toBeInTheDocument();
    expect(screen.queryByText("Dosa")).not.toBeInTheDocument();
  });
  it("announces the plan as soon as the workflow stores the row", async () => {
    render(<WaitingForPlan />);
    fireEvent.click(screen.getByRole("button", { name: "Plan history" }));
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    expect(await screen.findByText(/Your plan is on its way/)).toBeInTheDocument();
    expect(await screen.findByText(/Your new plan is here/, {}, { timeout: 4000 })).toBeInTheDocument();
  });
});
