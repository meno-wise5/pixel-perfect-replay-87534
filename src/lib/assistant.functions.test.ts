import { describe, expect, it } from "vitest";
import { ASSISTANT_WEBHOOK_URL, pickAnswer } from "./assistant.functions";
it("uses the requested answer-library test webhook", () => {
  expect(ASSISTANT_WEBHOOK_URL).toBe("https://visionnex.app.n8n.cloud/webhook-test/menowise-answer-library");
});
describe("pickAnswer", () => {
  it("reads answer field from n8n array reply", () => expect(pickAnswer([{ answer: "Hi" }])).toBe("Hi"));
  it("reads plain text reply", () => expect(pickAnswer("Plain")).toBe("Plain"));
  it("returns empty when no answer", () => expect(pickAnswer({ foo: 1 })).toBe(""));
});
