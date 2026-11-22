import { describe, expect, it } from "vitest";
import { ASSISTANT_WEBHOOK_URL, buildAssistantPayload, pickAnswer, stripIds } from "./assistant.functions";
it("uses the published answer-library webhook", () => {
  expect(ASSISTANT_WEBHOOK_URL).toBe("https://visionnex.app.n8n.cloud/webhook/menowise-answer-library");
});
it("sends only the question text, with no event name or personal data", () => {
  const payload = JSON.parse(buildAssistantPayload("What dietary changes are helpful during menopause?"));
  expect(payload).toEqual({ question: "What dietary changes are helpful during menopause?" });
  expect(payload).not.toHaveProperty("event");
  expect(payload).not.toHaveProperty("user_id");
});
describe("pickAnswer", () => {
  it("reads answer field from n8n array reply", () => expect(pickAnswer([{ answer: "Hi" }])).toBe("Hi"));
  it("reads plain text reply", () => expect(pickAnswer("Plain")).toBe("Plain"));
  it("returns empty when no answer", () => expect(pickAnswer({ foo: 1 })).toBe(""));
});
describe("stripIds", () => {
  const HOT_FLASHES =
    "Hot flashes are sudden waves of heat that can make your face, neck, and chest feel very warm or sweaty. " +
    "They’re the most common menopause symptom, but how often and how severe they are varies from person to person. [MEN-SW-004; MEN-SW-024]\n\n" +
    "If they’re affecting your sleep, work, or daily life, it’s a good idea to speak with a doctor or clinician.";
  const SLEEP =
    "Yes — menopause and perimenopause can affect sleep. Simple sleep habits may help, and CBT-I principles can be useful.  \n\n" +
    "Source IDs: MEN-SW-012; MEN-SW-013; MEN-SW-022";

  it("removes a bracketed ID group and keeps the sentences and paragraph break", () => {
    const out = stripIds(HOT_FLASHES);
    expect(out).not.toContain("MEN-SW");
    expect(out).toContain("person to person.");
    expect(out).toContain("If they’re affecting your sleep");
    expect(out).toContain("\n\n");
  });
  it("removes a trailing Source IDs line and keeps CBT-I", () => {
    const out = stripIds(SLEEP);
    expect(out).not.toContain("MEN-SW");
    expect(out).not.toMatch(/source ids/i);
    expect(out).toContain("CBT-I principles can be useful.");
  });
  it("removes inline and labelled IDs without leaving empty brackets or punctuation", () => {
    const out = stripIds("Mood changes are common (MEN-SW-009). Ref: 42. Some people find cooling strategies helpful.");
    expect(out).toBe("Mood changes are common. Some people find cooling strategies helpful.");
  });
  it("drops a Sources line that carried only IDs but keeps a named source", () => {
    expect(stripIds("Cooling strategies may help.\n\nSources: MEN-SW-004; MEN-SW-024")).toBe("Cooling strategies may help.");
    expect(stripIds("Cooling strategies may help.\n\nSources: NHS MenoWise guide")).toContain("Sources: NHS MenoWise guide");
  });
  it("drops markdown markers and the leftovers of removed IDs", () => {
    expect(stripIds("They’re called **vasomotor symptoms**. **; **")).toBe("They’re called vasomotor symptoms.");
  });
  it("keeps paragraph breaks and list lines", () => {
    expect(stripIds("A few things may help:\n- keep a regular sleep routine\n\nSources: MEN-SW-012")).toBe(
      "A few things may help:\n- keep a regular sleep routine",
    );
  });
});
