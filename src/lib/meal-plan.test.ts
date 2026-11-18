import { describe, expect, it } from "vitest";
import { errorAction, needsReview, readMealPlan } from "./meal-plan";

describe("meal plan replies", () => {
  it("maps error codes to the right next step", () => {
    for (const c of ["missing_token", "invalid_token", "token_rejected"]) expect(errorAction(c)).toBe("signin");
    expect(errorAction("preferences_not_found")).toBe("questionnaire");
    expect(errorAction("user_mismatch")).toBe("account");
    expect(errorAction("ownership_mismatch")).toBe("account");
    expect(errorAction("upstream_failed")).toBe("retry");
  });
  it("flags dietitian-review cells", () => {
    expect(needsReview("Needs dietitian review")).toBe(true);
    expect(needsReview("Idli")).toBe(false);
  });
  it("reads saved plan_content fields", () => {
    const v = readMealPlan({ meal_plan: [{ day: 2, dinner: "Roti" }], review_note: "n", disclaimer: "d" });
    expect(v.rows[0]).toMatchObject({ day: "2", dinner: "Roti", breakfast: "" });
    expect(v.review_note).toBe("n"); expect(v.disclaimer).toBe("d");
  });
});
