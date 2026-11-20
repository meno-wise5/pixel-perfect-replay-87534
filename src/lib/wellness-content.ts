import { neutralizeSummary } from "./neutral";

export const WELLNESS_CONSENT_VERSION = "2026-11-20.v1";
export const WELLNESS_INPUT_TABLES = ["symptom_entries", "daily_checkins", "period_entries", "quest_completions", "profiles", "health_reports"] as const;

export function wellnessSections(content: unknown): { title: string; text: string }[] {
  if (typeof content === "string") return [{ title: "Wellness Overview", text: neutralizeSummary(content) }];
  if (!content || typeof content !== "object") return [];
  const value = content as Record<string, unknown>;
  const groups = [
    { title: "Wellness Overview", keys: ["wellness_overview", "overview"] },
    { title: "Lifestyle Modifications", keys: ["lifestyle_modifications", "lifestyle"] },
    { title: "Points to Discuss with Your Healthcare Professional", keys: ["points_to_discuss", "healthcare_discussion", "points_to_discuss_with_your_healthcare_professional"] },
  ];
  const sections = groups.flatMap(group => {
    const text = group.keys.map(key => value[key]).find(item => typeof item === "string" || Array.isArray(item));
    const plain = typeof text === "string" ? text : Array.isArray(text) ? text.filter(item => typeof item === "string").join("\n") : "";
    return plain.trim() ? [{ title: group.title, text: neutralizeSummary(plain) }] : [];
  });
  if (sections.length) return sections;
  for (const key of ["summary", "wellness_summary", "wellness_content", "text", "output"]) {
    if (value[key]) return wellnessSections(value[key]);
  }
  return [];
}

export function wellnessError(code: string): string {
  const messages: Record<string, string> = {
    consent_required: "Please agree to AI processing before generating a Wellness Summary. Your consent may have been withdrawn.",
    no_saved_records: "No saved wellness records are available yet. Add a daily check-in before trying again.",
    no_uploaded_reports: "No uploaded health reports are available yet. Add a report in My Health Reports before trying again.",
    report_unreadable: "An uploaded report could not be read. Please check the file in My Health Reports.",
    save_failed: "Your summary could not be confirmed as saved. Please try again; the same request will be reused.",
    processing: "Your Wellness Summary is still being processed. Please try again shortly.",
  };
  return messages[code] ?? "We couldn't reach the summary service. Please try again shortly.";
}