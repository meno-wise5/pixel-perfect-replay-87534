// Turns n8n's matched research summary into one short, warm, plain-language
// paragraph. Runs server-side only. Falls back to the neutralized original.
import { generateResponse } from "@lovable.dev/ai-gateway";
import { neutralizeSummary } from "./neutral";

export function cleanPlainText(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, "") // bracketed citations / IDs, e.g. [1], [PMID 123]
    .replace(/\((?:PMID|DOI|ID|Ref)[^)]*\)/gi, "") // labelled research IDs
    .replace(/\([^)]*\b(?:19|20)\d{2}[a-z]?\s*\)/g, "") // author-year citations, e.g. (Smith et al., 2020)
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "") // bullets
    .replace(/[*_#`]/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export const FINDINGS_MIN_WORDS = 50;
export const FINDINGS_MAX_WORDS = 60;

// Trim an over-long paragraph to the word limit at a sentence boundary.
export function trimToWordLimit(text: string, max = FINDINGS_MAX_WORDS): string {
  if (wordCount(text) <= max) return text;
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [];
  let out = "";
  for (const s of sentences) {
    const next = (out + s).trim();
    if (wordCount(next) > max) break;
    out = next + " ";
  }
  return out.trim() || text.split(/\s+/).slice(0, max).join(" ") + ".";
}

const REWRITE_INSTRUCTIONS =
  "Rewrite the research summary as ONE paragraph of exactly 50 to 60 words in simple, warm, everyday language for someone who logged a menopause symptom. " +
  "Briefly say what the symptom is, then ALWAYS include the management approaches the summary mentions (for example lifestyle changes, therapies or treatments), described neutrally as things research has looked at or that people may discuss with a healthcare professional. " +
  "Use only facts stated in the summary; add no new claims, statistics, personal instructions, diagnoses, predictions or treatment recommendations, and do not rank or call any treatment the best or most effective. " +
  "Remove technical terms, research IDs, citations, author names, years in brackets and bullet points. Keep it relevant to the logged symptom and notes. No disclaimer, no headings, plain text only.";

function extractText(res: { output?: unknown }): string {
  return ((res.output ?? []) as any[])
    .flatMap((item: any) => (item.type === "message" ? item.content ?? [] : []))
    .filter((c: any) => c.type === "output_text")
    .map((c: any) => c.text as string)
    .join(" ");
}

export async function toPlainFindings(summary: string, symptom: string, notes?: string): Promise<string> {
  const fallback = trimToWordLimit(cleanPlainText(neutralizeSummary(summary)));
  const input = `Logged symptom: ${symptom}\nUser notes: ${notes?.trim() || "none"}\n\nResearch summary:\n${summary}`;
  try {
    let out = cleanPlainText(neutralizeSummary(extractText(await generateResponse({ model: "openai/gpt-6-astra", instructions: REWRITE_INSTRUCTIONS, input }))));
    // One corrective pass when the length misses the 50-60 word window.
    if (out && (wordCount(out) < FINDINGS_MIN_WORDS || wordCount(out) > FINDINGS_MAX_WORDS)) {
      const retry = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          `The paragraph below is ${wordCount(out)} words. Rewrite it as ONE paragraph of exactly 50 to 60 words, keeping the same facts and simple warm tone. ` +
          "No citations, IDs, author names, bullet points, headings or disclaimer. Plain text only.",
        input: out,
      });
      const retried = cleanPlainText(neutralizeSummary(extractText(retry)));
      if (retried && wordCount(retried) >= FINDINGS_MIN_WORDS && wordCount(retried) <= FINDINGS_MAX_WORDS) out = retried;
    }
    if (!out) return fallback;
    return wordCount(out) > FINDINGS_MAX_WORDS ? trimToWordLimit(out) : out;
  } catch (err) {
    console.error("Plain findings rewrite failed", err);
    return fallback;
  }
}
