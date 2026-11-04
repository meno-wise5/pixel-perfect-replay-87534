import type { EntryInput } from "./symptoms";

export type Delivery =
  | { status: "sending" }
  | { status: "delivered"; deliveredAt: string; findings?: Findings | undefined }
  | { status: "failed"; error: string };

export type Findings = { matched: boolean; summary: string };

export type DeliveryResult = { ok: true; findings?: Findings | undefined } | { ok: false; status: number };

export async function attemptDelivery(
  input: EntryInput,
  email: string | undefined,
  send: (data: EntryInput & { email?: string | undefined }) => Promise<DeliveryResult>,
): Promise<Delivery> {
  try {
    const result = await send({ ...input, email });
    if (result.ok) return { status: "delivered", deliveredAt: new Date().toISOString(), findings: result.findings };
    return {
      status: "failed",
      error: result.status === 404
        ? "n8n isn't listening. Make sure the workflow is active, then retry."
        : `n8n did not accept the entry (HTTP ${result.status}).`,
    };
  } catch {
    return { status: "failed", error: "Receipt wasn't confirmed. Check your connection before retrying; n8n may already have received it." };
  }
}