import { describe, expect, it } from "vitest";
import { pickAnswer } from "./assistant.functions";
describe("pickAnswer", () => {
  it("reads answer field from n8n array reply", () => expect(pickAnswer([{ answer: "Hi" }])).toBe("Hi"));
  it("reads plain text reply", () => expect(pickAnswer("Plain")).toBe("Plain"));
  it("returns empty when no answer", () => expect(pickAnswer({ foo: 1 })).toBe(""));
});
