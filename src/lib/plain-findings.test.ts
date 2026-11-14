import { describe, expect, it } from "vitest";
import { cleanPlainText } from "./plain-findings";
describe("cleanPlainText", () => {
  it("removes bullets, research IDs and line breaks", () => {
    const out = cleanPlainText("- Cooling helps [PMID 123]\n* Layers (DOI 10.1/x) help");
    expect(out).toBe("Cooling helps Layers help");
  });
});
