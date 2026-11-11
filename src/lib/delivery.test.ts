import { describe, expect, it, vi } from "vitest";
import { attemptDelivery } from "./delivery";
import type { EntryInput } from "./symptoms";

const entry: EntryInput = { date: "2026-11-04", symptom: "Hot flashes", severity: 5, context: "Not sure", notes: "Delivery check" };

describe("n8n delivery", () => {
  it("marks a receipt only after n8n accepts the entry", async () => {
    const send = vi.fn().mockResolvedValue({ ok: true });
    const result = await attemptDelivery(entry, send);
    expect(result.status).toBe("delivered");
    expect(send).toHaveBeenCalledWith(entry);
  });
  it("marks rejected deliveries as failed", async () => {
    expect((await attemptDelivery(entry, async () => ({ ok: false, status: 404 }))).status).toBe("failed");
  });
  it("marks network failures as unconfirmed rather than received", async () => {
    expect((await attemptDelivery(entry, async () => { throw new Error("offline"); })).status).toBe("failed");
  });
  it("retries the same payload and can recover without creating an entry", async () => {
    const send = vi.fn().mockResolvedValueOnce({ ok: false, status: 404 }).mockResolvedValueOnce({ ok: true });
    expect((await attemptDelivery(entry, send)).status).toBe("failed");
    expect((await attemptDelivery(entry, send)).status).toBe("delivered");
    expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe("findings", () => {
  it("keeps matched summary", async () => {
    const result = await attemptDelivery(entry, async () => ({ ok: true, findings: { matched: true, summary: "S" } }));
    expect(result.status === "delivered" && result.findings).toEqual({ matched: true, summary: "S" });
  });
  it("keeps unmatched", async () => {
    const result = await attemptDelivery(entry, async () => ({ ok: true, findings: { matched: false, summary: "" } }));
    expect(result.status === "delivered" && result.findings?.matched).toBe(false);
  });
});
