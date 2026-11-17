import type { Json } from "@/integrations/supabase/types";

/** The workflow stores the request_id inside plan_content so a plan can be matched to the press that asked for it. */
export function planRequestId(content: Json): string | null {
  if (content && typeof content === "object" && !Array.isArray(content)) {
    const id = (content as Record<string, Json>)["request_id"];
    return typeof id === "string" ? id : null;
  }
  return null;
}

/** One id per intentional press; a retry of a failed or pending request keeps the same id. */
export function nextRequestId(current: string | null, retry: boolean, make: () => string = () => crypto.randomUUID()): string {
  return retry && current ? current : make();
}
