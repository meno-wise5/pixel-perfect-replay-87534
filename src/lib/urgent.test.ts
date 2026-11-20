import { describe, expect, it } from "vitest";
import { isUrgent } from "./urgent";
describe("isUrgent", () => {
  it("flags emergency warning signs", () => { expect(isUrgent("I have chest pain and feel dizzy")).toBe(true); expect(isUrgent("very heavy bleeding today")).toBe(true); });
  it("leaves routine questions alone", () => { expect(isUrgent("How can I improve my sleep?")).toBe(false); });
});
