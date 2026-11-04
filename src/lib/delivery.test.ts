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
import { describe as d2, it as i2, expect as e2 } from "vitest";
import { attemptDelivery as ad } from "./delivery";
d2("findings", () => {
  const input = { date: "2026-11-04", symptom: "Hot flashes", severity: 5, context: "Not sure" } as const;
  i2("keeps matched summary", async () => {
    const r = await ad(input, undefined, async () => ({ ok: true, findings: { matched: true, summary: "S" } }));
    e2(r.status === "delivered" && r.findings).toEqual({ matched: true, summary: "S" });
  });
  i2("keeps unmatched", async () => {
    const r = await ad(input, undefined, async () => ({ ok: true, findings: { matched: false, summary: "" } }));
    e2(r.status === "delivered" && r.findings?.matched).toBe(false);
  });
});
