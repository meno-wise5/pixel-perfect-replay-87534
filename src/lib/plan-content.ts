// Turns whatever JSON the approved food-data workflow stores in plan_content into readable lines.
// Nothing is invented here: only keys and values that are actually present are shown.

const MAX_ROWS = 120;
const MAX_SOURCES = 40;
const TECHNICAL_KEYS = new Set(["id", "user_id", "preference_id", "created_at", "updated_at"]);

export type PlanRow = { label: string; value: string; depth: number };

const isText = (value: unknown) => typeof value === "string" || typeof value === "number" || typeof value === "boolean";

function pretty(key: string) {
  const words = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim().toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "";
}

export function planRows(content: unknown, depth = 0, out: PlanRow[] = []): PlanRow[] {
  if (out.length >= MAX_ROWS || content === null || content === undefined) return out;
  if (Array.isArray(content)) {
    for (const item of content) {
      if (out.length >= MAX_ROWS) break;
      if (isText(item)) out.push({ label: "", value: String(item), depth });
      else if (item && typeof item === "object") planRows(item, depth, out);
    }
    return out;
  }
  if (typeof content === "object") {
    for (const [key, value] of Object.entries(content as Record<string, unknown>)) {
      if (out.length >= MAX_ROWS) break;
      if (TECHNICAL_KEYS.has(key) || value === null || value === undefined || value === "") continue;
      if (isText(value)) out.push({ label: pretty(key), value: String(value), depth });
      else if (Array.isArray(value) && value.every(isText)) out.push({ label: pretty(key), value: value.map(String).join(", "), depth });
      else { out.push({ label: pretty(key), value: "", depth }); planRows(value, depth + 1, out); }
    }
    return out;
  }
  out.push({ label: "", value: String(content), depth });
  return out;
}

export function sourceLines(content: unknown, out: string[] = [], limit = MAX_SOURCES): string[] {
  if (out.length >= limit) return out;
  if (isText(content)) { out.push(String(content)); return out; }
  if (Array.isArray(content)) {
    for (const item of content) { if (out.length >= limit) break; sourceLines(item, out, limit); }
    return out;
  }
  if (content && typeof content === "object") {
    for (const [key, value] of Object.entries(content as Record<string, unknown>)) {
      if (out.length >= limit) break;
      if (isText(value)) out.push(`${pretty(key)}: ${value}`);
      else sourceLines(value, out, limit);
    }
  }
  return out;
}
