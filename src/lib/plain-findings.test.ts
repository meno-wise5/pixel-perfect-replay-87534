import { describe, expect, it } from "vitest";
import { cleanPlainText, FINDINGS_MAX_WORDS, FINDINGS_MIN_WORDS, trimToWordLimit, wordCount } from "./plain-findings";

describe("findings word window", () => {
  it("allows 60 to 70 words", () => {
    expect(FINDINGS_MIN_WORDS).toBe(60);
    expect(FINDINGS_MAX_WORDS).toBe(70);
  });
});

describe("cleanPlainText", () => {
  it("removes bullets, research IDs and line breaks", () => {
    const out = cleanPlainText("- Cooling helps [PMID 123]\n* Layers (DOI 10.1/x) help");
    expect(out).toBe("Cooling helps Layers help");
  });

  it("removes numeric bracket citations", () => {
    expect(cleanPlainText("Cooling helps [1] and layers help [2, 3].")).toBe("Cooling helps and layers help.");
  });

  it("removes author-year citations", () => {
    expect(cleanPlainText("Cooling helps (Smith et al., 2020) and layers help (Jones, 2019a).")).toBe(
      "Cooling helps and layers help.",
    );
  });
});

describe("wordCount", () => {
  it("counts words separated by whitespace", () => {
    expect(wordCount("one two  three")).toBe(3);
  });
});

describe("trimToWordLimit", () => {
  it("keeps text already within the limit unchanged", () => {
    expect(trimToWordLimit("Short text.", 70)).toBe("Short text.");
  });

  it("trims an over-long paragraph at a sentence boundary", () => {
    const s1 = Array.from({ length: 40 }, (_, i) => `w${i}`).join(" ") + ".";
    const s2 = Array.from({ length: 40 }, (_, i) => `x${i}`).join(" ") + ".";
    const out = trimToWordLimit(`${s1} ${s2}`, 70);
    expect(wordCount(out)).toBeLessThanOrEqual(70);
    expect(out).toBe(s1);
  });

  it("hard-truncates when no sentence fits the limit", () => {
    const long = Array.from({ length: 80 }, (_, i) => `w${i}`).join(" ");
    const out = trimToWordLimit(long, 70);
    expect(wordCount(out.replace(/\.$/, ""))).toBeLessThanOrEqual(70);
  });
});
