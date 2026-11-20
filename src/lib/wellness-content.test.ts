import { describe, expect, it } from "vitest";
import { wellnessSections } from "./wellness-content";

describe("wellness content contracts", () => {
  it("keeps both paragraphs from the existing summary format", () => {
    expect(wellnessSections({ summary: "Saved observations.\n\nSecond paragraph." })[0]?.text).toBe("Saved observations.\n\nSecond paragraph.");
  });
  it("reads only supplied overview, lifestyle and discussion content without inventing missing sections", () => {
    expect(wellnessSections({ wellness_overview: "Saved observations.", lifestyle_modifications: "Research explores sleep routines.", points_to_discuss: ["Recorded uncertainties."] }).map(section => section.text)).toEqual(["Saved observations.", "Research explores sleep routines.", "Recorded uncertainties."]);
    expect(wellnessSections({ wellness_overview: "Saved observations." })).toHaveLength(1);
  });
});