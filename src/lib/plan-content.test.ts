import { describe, expect, it } from "vitest";
import { planRows, sourceLines } from "./plan-content";

describe("plan content rendering", () => {
  it("shows only the labels and values that are actually stored", () => {
    const rows = planRows({
      plan_title: "Seven day plan",
      user_id: "secret-owner",
      preference_id: "pref-1",
      diet_type: "Vegetarian",
      cuisine_regions: ["South Indian", "West Indian"],
      days: [{ day: "Monday", meals: [{ slot: "Breakfast", food: "Idli", quantity: "3 pieces" }] }],
    });
    expect(rows).toEqual([
      { label: "Plan title", value: "Seven day plan", depth: 0 },
      { label: "Diet type", value: "Vegetarian", depth: 0 },
      { label: "Cuisine regions", value: "South Indian, West Indian", depth: 0 },
      { label: "Days", value: "", depth: 0 },
      { label: "Day", value: "Monday", depth: 1 },
      { label: "Meals", value: "", depth: 1 },
      { label: "Slot", value: "Breakfast", depth: 2 },
      { label: "Food", value: "Idli", depth: 2 },
      { label: "Quantity", value: "3 pieces", depth: 2 },
    ]);
  });
  it("keeps going instead of failing on unexpected shapes", () => {
    expect(planRows("Idli, 3 pieces")).toEqual([{ label: "", value: "Idli, 3 pieces", depth: 0 }]);
    expect(planRows(null)).toEqual([]);
    expect(planRows(undefined)).toEqual([]);
  });
  it("lists source references without inventing any", () => {
    expect(sourceLines(["RS01", { source_id: "RS02", page: 4 }])).toEqual(["RS01", "Source id: RS02", "Page: 4"]);
  });
});
