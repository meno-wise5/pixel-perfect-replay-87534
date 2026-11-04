import { describe, expect, it, vi } from "vitest";
import { attemptDelivery } from "./delivery";
import type { EntryInput } from "./symptoms";

const entry: EntryInput = { date: "2026-11-04", symptom: "Hot flashes", severity: 5, context: "Not sure", notes: "Delivery check" };

describe("n8n delivery", () => {
  it("marks a receipt only after n8n accepts the entry", async () => {
    const send = vi.fn().mockResolvedValue({ ok: true });
    const result = await attemptDelivery(entry, "demo@example.com", send);
    expect(result.status).toBe("delivered");
    expect(send).toHaveBeenCalledWith({ ...entry, email: "demo@example.com" });
  });
  it("marks rejected deliveries as failed", async () => {
    expect((await attemptDelivery(entry, undefined, async () => ({ ok: false, status: 404 }))).status).toBe("failed");
  });
  it("marks network failures as unconfirmed rather than received", async () => {
    expect((await attemptDelivery(entry, undefined, async () => { throw new Error("offline"); })).status).toBe("failed");
  });
  it("retries the same payload and can recover without creating an entry", async () => {
    const send = vi.fn().mockResolvedValueOnce({ ok: false, status: 404 }).mockResolvedValueOnce({ ok: true });
    expect((await attemptDelivery(entry, "demo@example.com", send)).status).toBe("failed");
    expect((await attemptDelivery(entry, "demo@example.com", send)).status).toBe("delivered");
    expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
    expect(send).toHaveBeenCalledTimes(2);
  });
});