import { CheckCircle2, CircleAlert, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import type { SymptomEntry } from "@/lib/symptoms";
import { FINDINGS_DISCLAIMER } from "@/lib/neutral";

export function DeliveryStatus({ entry }: { entry: SymptomEntry }) {
  const { retryDelivery } = useApp();
  if (entry.sample) return <p className="text-xs text-muted-foreground">n8n · Sample — not sent</p>;
  const delivery = entry.delivery;
  if (!delivery) return <p className="text-xs text-muted-foreground">n8n · Not sent</p>;
  return (
    <div className="space-y-1" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {delivery.status === "sending" && <span className="inline-flex items-center gap-1 text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" /> Sending to n8n…</span>}
        {delivery.status === "delivered" && <span title={`Received ${new Date(delivery.deliveredAt).toLocaleString()}`} className="inline-flex items-center gap-1 text-primary"><CheckCircle2 className="h-3.5 w-3.5" /> Received by n8n</span>}
        {delivery.status === "failed" && <>
          <span className="inline-flex items-center gap-1 text-destructive"><CircleAlert className="h-3.5 w-3.5" /> n8n delivery failed</span>
          <Button variant="outline" size="sm" aria-label={`Retry delivery for ${entry.symptom} on ${entry.date}`} onClick={() => retryDelivery(entry.id)}><RotateCw className="h-3.5 w-3.5" /> Retry</Button>
        </>}
      </div>
      {delivery.status === "delivered" && delivery.findings && (
        <div className="mt-2 rounded-2xl border border-border bg-secondary/40 p-3 text-sm">
          {delivery.findings.matched ? <>
            <p className="font-medium">Related findings</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{delivery.findings.summary}</p>
            <p className="mt-2 text-xs text-muted-foreground">{FINDINGS_DISCLAIMER}</p>
          </> : <p className="text-muted-foreground">No research findings for this symptom yet.</p>}
        </div>
      )}
      {delivery.status === "failed" && <p className="max-w-md text-xs text-muted-foreground">{delivery.error}</p>}
    </div>
  );
}