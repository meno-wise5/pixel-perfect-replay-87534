import { describe, expect, it } from "vitest";
import { WELLNESS_WEBHOOK_URL } from "./wellness-summary.functions";

describe("Wellness Summary destination", () => {
  it("uses the production webhook supplied by the user", () => {
    expect(WELLNESS_WEBHOOK_URL).toBe("https://visionnex.app.n8n.cloud/webhook/menowise-wellness-summary");
  });
});