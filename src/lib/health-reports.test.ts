import { describe, it, expect } from "vitest";
import { validateReport, reportPath, REPORT_LIMIT } from "./health-reports";
describe("private report validation", () => {
  it("allows PDF, JPG, JPEG and PNG", () => {
    for (const [name, type] of [["report.pdf", "application/pdf"], ["report.jpg", "image/jpeg"], ["report.jpeg", "image/jpeg"], ["report.png", "image/png"]]) {
      if (!name || !type) throw new Error("missing case");
      expect(() => validateReport({ name, type, size: 100 })).not.toThrow();
    }
  });
  it("enforces a 10 MB maximum", () => {
    expect(REPORT_LIMIT).toBe(10485760);
    expect(() => validateReport({ name: "r.pdf", type: "application/pdf", size: 10485761 })).toThrow();
  });
  it("rejects unsupported and empty files", () => {
    expect(() => validateReport({ name: "r.exe", type: "application/pdf", size: 10 })).toThrow();
    expect(() => validateReport({ name: "r.pdf", type: "application/pdf", size: 0 })).toThrow();
  });
  it("uses owner/unique-file/filename folders without path traversal", () => {
    expect(reportPath("owner", "unique", "../r.pdf")).toBe("owner/unique/.._r.pdf");
  });
});