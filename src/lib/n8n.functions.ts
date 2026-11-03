import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CONTEXT_TAGS, SYMPTOMS } from "./symptoms";

// Test webhook: only listens while "Listen for test event" is active in the n8n editor.
const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook-test/bf799d41-ffe0-4af0-a02f-49930db95231";

const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  symptom: z.enum(SYMPTOMS),
  severity: z.number().int().min(0).max(10),
  durationMinutes: z.number().min(0).optional(),
  notes: z.string().max(2000).optional(),
  context: z.enum(CONTEXT_TAGS),
  email: z.string().email().max(255).optional(),
});

export const sendEntryToN8n = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => entrySchema.parse(d))
  .handler(async ({ data }) => {
    const res = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "symptom_saved", sentAt: new Date().toISOString(), entry: data }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`n8n webhook failed [${res.status}]: ${body}`);
      return { ok: false as const, status: res.status };
    }
    return { ok: true as const };
  });
