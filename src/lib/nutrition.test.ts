import { describe, expect, it } from "vitest";
import { EMPTY_ANSWERS, foodInputSchema, mealSlots, toggleChoice, validateDietStep, waterInputSchema, waterSummary } from "./nutrition";

describe("nutrition rules", () => {
  it("uses exactly three main meals for 3 meals per day", () => { expect(mealSlots(3)).toEqual(["Breakfast", "Lunch", "Dinner"]); });
  it("adds only evening snack for 4 meals per day", () => { expect(mealSlots(4)).toEqual(["Breakfast", "Lunch", "Evening snack", "Dinner"]); });
  it("adds both snacks for 5 meals per day", () => { expect(mealSlots(5)).toEqual(["Breakfast", "Mid-morning snack", "Lunch", "Evening snack", "Dinner"]); });
  it("allows optional portion-sizing details to be skipped", () => { expect(validateDietStep({ ...EMPTY_ANSWERS, state: "Kerala", region: "South" }, 0)).toBeNull(); });
  it("rejects fractional exact age", () => { expect(validateDietStep({ ...EMPTY_ANSWERS, state: "Kerala", region: "South", age: "45.5" }, 0)).not.toBeNull(); });
  it("keeps None exclusive from declared allergies", () => { expect(toggleChoice(["Peanuts"], "None")).toEqual(["None"]); expect(toggleChoice(["None"], "Milk")).toEqual(["Milk"]); });
  it("keeps Prefer not to say exclusive from health conditions", () => { expect(toggleChoice(["Heart disease"], "Prefer not to say")).toEqual(["Prefer not to say"]); });
  it("requires description for Other diet", () => { expect(validateDietStep({ ...EMPTY_ANSWERS, diet_type: "Other", allergies: ["None"], cuisine_regions: ["South"] }, 2)).not.toBeNull(); });
  it("does not accept manually invented nutrition fields", () => { const input = foodInputSchema.parse({ date: "2026-10-01", slot: "Breakfast", name: "Poha", portion: "1 katori", time: "08:00", notes: "", calories: 123 }); expect(input).not.toHaveProperty("calories"); });
  it("rejects future diary entries", () => { expect(foodInputSchema.safeParse({ date: "2099-01-01", slot: "Breakfast", name: "Poha", portion: "1 katori", time: "08:00", notes: "" }).success).toBe(false); });
  it("defaults to no universal water target and isolates each day", () => { const data = [{ id: "1", date: "2026-10-01", ml: 500 }, { id: "2", date: "2026-10-02", ml: 250 }]; expect(waterSummary(data, "2026-10-01", null, 250)).toEqual({ total: 500, glasses: 2, remaining: null, progress: 0 }); expect(waterSummary(data, "2026-10-03", 1000, 250).total).toBe(0); });
  it("shows user-defined remaining target without negative progress", () => { expect(waterSummary([{ id: "1", date: "2026-10-01", ml: 750 }], "2026-10-01", 500, 250)).toEqual({ total: 750, glasses: 3, remaining: 0, progress: 100 }); });
  it("rejects zero or negative water quantities", () => { expect(waterInputSchema.safeParse({ date: "2026-10-01", ml: 0 }).success).toBe(false); expect(waterInputSchema.safeParse({ date: "2026-10-01", ml: -250 }).success).toBe(false); });
});