import { describe, expect, it } from "vitest";
import { FINDINGS_DISCLAIMER, neutralizeSummary } from "./neutral";

describe("neutralizeSummary", () => {
  it("removes treatment superlatives and prescribing directives", () => {
    const out = neutralizeSummary(
      "Hormone therapy is the most effective treatment, and NICE advises offering it. Doctors recommend discussing options early.",
    );
    expect(out).not.toMatch(/most effective treatment/i);
    expect(out).not.toMatch(/advises offering/i);
    expect(out).not.toMatch(/recommend/i);
  });

  it("softens directives aimed at the reader", () => {
    expect(neutralizeSummary("You should track your symptoms daily.")).toMatch(/may want to/);
    expect(neutralizeSummary("You should track your symptoms daily.")).not.toMatch(/should/i);
  });

  it("never leaves prescribing or diagnosing language", () => {
    const out = neutralizeSummary("Your clinician can prescribe therapy once a diagnosis is confirmed.");
    expect(out).not.toMatch(/prescrib/i);
    expect(out).not.toMatch(/diagnos/i);
  });

  it("never predicts outcomes", () => {
    const out = neutralizeSummary("This will reduce hot flashes within weeks.");
    expect(out).not.toMatch(/\bwill reduce\b/i);
    expect(out).toMatch(/may reduce/i);
  });

  it("leaves already-neutral wording unchanged", () => {
    const text = "Some people find cooling strategies helpful during hot flashes.";
    expect(neutralizeSummary(text)).toBe(text);
  });

  it("exposes a standing not-medical-advice disclaimer", () => {
    expect(FINDINGS_DISCLAIMER).toMatch(/not medical advice/i);
  });
});
