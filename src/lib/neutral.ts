// Neutral wording guard for research summaries received from n8n.
// Project rule: never diagnose, prescribe, predict, or present treatment
// directives. n8n text is shown as-is, so it is rewritten here before it is
// stored or displayed.

export const FINDINGS_DISCLAIMER = "General research information — not medical advice.";

const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Direct directives at the reader
  [/\b(you|you're|you are|she|she's|she is|women|woman)\s+(should|must|need to|needs to|have to)\b/gi, "$1 may want to"],
  [/\bmake sure (you|she)\b/gi, "consider whether"],
  // Treatment superlatives and recommendations
  [/\bis the most effective treatment\b/gi, "is a treatment that has been studied"],
  [/\bare the most effective treatments?\b/gi, "are treatments that have been studied"],
  [/\b(?:the|a)\s+most effective (treatments?|options?|therap(?:y|ies))\b/gi, "a studied $1"],
  [/\b(doctors|clinicians|guidelines|guidance)\s+(recommend|advises|advise|suggests|suggest)\b/gi, "$1 discuss"],
  [/\badvises? offering\b/gi, "discusses"],
  [/\b(we|experts)\s+(recommend|advise|suggest)\b/gi, "$1 mention"],
  [/\brecommended\b/gi, "discussed"],
  [/\badvised\b/gi, "mentioned"],
  // Prescribing and diagnosing language
  [/\bprescri(?:be|bes|bed|bing|ption|ptions)\b/gi, "treatment option"],
  [/\bdiagnos(?:e|es|ed|ing)\b/gi, "evaluate"],
  [/\bdiagnosis\b/gi, "assessment"],
  // Prediction language
  [/\bwill\s+(reduce|relieve|cure|prevent|eliminate|stop|cause|worsen)\b/gi, "may $1"],
  [/\bguaranteed to\b/gi, "being studied to"],
  [/\bcures?\b/gi, "may help with"],
];

export function neutralizeSummary(text: string): string {
  let out = text;
  for (const [pattern, replacement] of RULES) out = out.replace(pattern, replacement);
  return out.replace(/[ \t]{2,}/g, " ").trim();
}
