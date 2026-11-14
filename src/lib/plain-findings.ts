// Turns n8n's matched research summary into one short, warm, plain-language
// paragraph. Runs server-side only. Falls back to the neutralized original.
import { generateResponse } from "@lovable.dev/ai-gateway";
import { neutralizeSummary } from "./neutral";

export function cleanPlainText(text: string): string {
  return text
    .replace(/\[[^\]]*\]|\((?:PMID|DOI|ID|Ref)[^)]*\)/gi, "") // research IDs / citations
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "") // bullets
    .replace(/[*_#`]/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function toPlainFindings(summary: string, symptom: string, notes?: string): Promise<string> {
  const fallback = cleanPlainText(neutralizeSummary(summary));
  try {
    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Rewrite the research summary as ONE paragraph of 50-60 words in simple, warm, everyday language for someone who logged a menopause symptom. " +
        "Use only facts stated in the summary; add no new claims, statistics, advice, instructions, diagnoses, predictions or treatment recommendations, and do not rank or call any treatment the best or most effective. " +
        "Remove technical terms, research IDs, citations and bullet points. Keep it relevant to the logged symptom and notes. No disclaimer, no headings, plain text only.",
      input: `Logged symptom: ${symptom}\nUser notes: ${notes?.trim() || "none"}\n\nResearch summary:\n${summary}`,
    });
    const text = (res.output ?? [])
      .flatMap((item: any) => (item.type === "message" ? item.content ?? [] : []))
      .filter((c: any) => c.type === "output_text")
      .map((c: any) => c.text as string)
      .join(" ");
    const out = cleanPlainText(neutralizeSummary(text));
    return out || fallback;
  } catch (err) {
    console.error("Plain findings rewrite failed", err);
    return fallback;
  }
}
