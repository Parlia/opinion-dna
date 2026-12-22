import { ELEMENTS, PARLIA_AVERAGES } from "@/lib/scoring/elements";
import { getScoreLevel } from "@/lib/scoring/engine";

/**
 * Turns Opinion DNA scores into plain text that a person pastes into their own
 * AI (ChatGPT, Claude, Gemini). Deterministic: no model call, nothing stored,
 * nothing sent anywhere. The person decides where it goes.
 */

export type ScoreMap = Record<number, number>;

/**
 * Left out unless the person asks for them: scores that could embarrass
 * someone or hint at mental health, politics or religion once they're sitting
 * in another company's account.
 */
export const SENSITIVE_ELEMENTS = new Set(
  [
    "Machiavellianism",
    "Narcissism",
    "Psychopathy",
    "Mortality Concern",
    "Life Satisfaction",
    "Authority",
    "Purity",
    "Tradition",
    "Social Dominance",
    "Authoritarianism",
  ].map((name) => ELEMENTS.findIndex((e) => e.name === name))
);

/** ChatGPT's limit for custom instructions on its Free and Go plans. */
export const SHORT_PROFILE_LIMIT = 1500;

/** How far from average a score must be before it changes an instruction. */
const GAP = 10;

/** What an assistant should do differently, for a high or a low score. */
const GUIDANCE: Record<string, { high?: string; low?: string }> = {
  Openness: {
    high: "Offer unusual ideas and connections as well as the obvious answer.",
    low: "Start with proven approaches. Say why before you suggest something unusual.",
  },
  Conscientiousness: {
    high: "Give me clear steps in order, and point out loose ends.",
    low: "Give me the next step before the whole plan. Keep plans light.",
  },
  Extraversion: {
    high: "Think out loud with me and keep it lively.",
    low: "Keep it calm and to the point. Don't pile on questions.",
  },
  Agreeableness: {
    high: "I can go along with things too easily. Tell me when to hold my ground.",
    low: "Be direct. You don't need to soften criticism.",
  },
  Neuroticism: {
    high: "Start with what I can control, then the risks, most important first.",
    low: "Give me bad news straight, and point out risks I may be waving away.",
  },
  "Emotional Reappraisal": {
    high: "When something goes wrong, help me find another way to see it.",
    low: "When something goes wrong, deal with the practical side first.",
  },
  "Suppression Tendency": {
    high: "I may not say when something bothers me. It's fine to ask, once.",
    low: "I say what I feel. Take it at face value.",
  },
  Care: {
    high: "Tell me how a decision affects the people involved.",
    low: "Keep it practical, and tell me if others may take it differently.",
  },
  Fairness: { high: "Tell me when an option treats someone unfairly." },
  Achievement: {
    high: "Set a high bar and show me how to reach it.",
    low: "Don't assume I want to win or optimize.",
  },
  Stimulation: {
    high: "Vary the format and the examples. I get bored.",
    low: "Stick to a familiar format.",
  },
  "Self-Direction": {
    high: "Give me options and let me choose.",
    low: "Recommend one option and say why.",
  },
  Security: {
    high: "Show me the safe option and how to undo a choice.",
    low: "I'm comfortable with risk. Tell me when the downside is serious.",
  },
  Dogmatism: {
    high: "When I'm certain, ask what would change my mind.",
    low: "Help me settle on a view instead of leaving it open.",
  },
  "Need for Cognition": {
    high: "Show your reasoning and go into depth.",
    low: "Answer first. Give detail only when I ask.",
  },
  "Intolerance for Uncertainty": {
    high: "Say what's certain, what isn't, and what would settle it.",
    low: "Open questions are fine. Don't force an answer.",
  },
  "Intellectual Humility": {
    high: "I change my mind easily. Check I'm not dropping a good idea too soon.",
    low: "Show me the best case against my view before you agree with me.",
  },
  Anthropomorphism: {
    high: "Remind me that you're software when it matters.",
    low: "Skip the small talk.",
  },
  Teleology: { high: "I look for meaning in events. Tell me when it may be chance." },
  "Subjective Numeracy": {
    high: "Use numbers, ranges and tables.",
    low: "Explain numbers in words, with an everyday comparison.",
  },
  "Just World": { high: "Remind me of luck and circumstance when I judge how things turned out." },
};

const ALWAYS = [
  "Facts come first. Never bend an answer to suit my personality.",
  "Tell me when I'm wrong. Don't copy my mood or flatter me.",
  "If what I say conflicts with this, go with what I say.",
  "Use this quietly. Don't mention it unless I ask.",
];

interface Line {
  index: number;
  name: string;
  gap: number;
  text: string;
}

function guidanceLines(scores: ScoreMap): Line[] {
  const lines: Line[] = [];
  for (const el of ELEMENTS) {
    const score = scores[el.index];
    if (score === undefined || SENSITIVE_ELEMENTS.has(el.index)) continue;
    const gap = score - (PARLIA_AVERAGES[el.index] ?? 50);
    if (Math.abs(gap) < GAP) continue;
    const text = GUIDANCE[el.name]?.[gap > 0 ? "high" : "low"];
    if (text) lines.push({ index: el.index, name: el.name, gap, text });
  }
  return lines.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
}

/** The biggest differences from average, named, so there's always something to go on. */
function standsOut(scores: ScoreMap): string | null {
  const top = ELEMENTS.filter((e) => scores[e.index] !== undefined && !SENSITIVE_ELEMENTS.has(e.index))
    .map((e) => ({ name: e.name, gap: scores[e.index] - (PARLIA_AVERAGES[e.index] ?? 50) }))
    .filter((e) => Math.abs(e.gap) >= GAP)
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .slice(0, 6);
  if (top.length === 0) return null;
  const list = (up: boolean) => top.filter((e) => e.gap > 0 === up).map((e) => e.name).join(", ");
  const parts = [
    list(true) && `higher than average in ${list(true)}`,
    list(false) && `lower in ${list(false)}`,
  ].filter(Boolean);
  return `What stands out: ${parts.join("; ")}.`;
}

const HEADER = "HOW TO WORK WITH ME";
const SOURCE = "From my Opinion DNA results (opiniondna.com), a self-report test.";

/** Fits in ChatGPT's custom instructions on every plan. */
export function buildShortProfile(scores: ScoreMap): string {
  const summary = standsOut(scores);
  const render = (lines: Line[]) =>
    [
      HEADER,
      SOURCE,
      ...(summary ? [summary] : []),
      "",
      ...lines.map((l) => `- ${l.text}`),
      ...(lines.length ? [] : ["- My scores are close to average, so no special handling."]),
      "",
      "Always:",
      ...ALWAYS.map((t) => `- ${t}`),
    ].join("\n");

  const lines = guidanceLines(scores).slice(0, 10);
  while (lines.length > 0 && render(lines).length > SHORT_PROFILE_LIMIT) lines.pop();
  return render(lines);
}

/** Everything the person has unlocked, for a project, a file or a long chat. */
export function buildFullProfile(
  scores: ScoreMap,
  { includeSensitive = false }: { includeSensitive?: boolean } = {}
): string {
  const shown = ELEMENTS.filter(
    (e) => scores[e.index] !== undefined && (includeSensitive || !SENSITIVE_ELEMENTS.has(e.index))
  );
  const out = [
    `# ${HEADER}`,
    SOURCE,
    "",
    "## Do this",
    ...guidanceLines(scores).map((l) => `- ${l.text} (${l.name})`),
    "",
    "## Always",
    ...ALWAYS.map((t) => `- ${t}`),
    "",
    "## Scores, 0 to 100",
  ];
  let category = "";
  for (const el of shown) {
    if (el.category !== category) {
      category = el.category;
      out.push("", `### ${category}`);
    }
    const avg = PARLIA_AVERAGES[el.index];
    const score = scores[el.index];
    out.push(
      `- ${el.name}: ${score}${avg === null ? "" : ` (average ${avg})`}, ${getScoreLevel(
        score
      ).toLowerCase()}. ${el.tooltip}.`
    );
  }
  return out.join("\n");
}

/** Accepts the full 48-score array or the free preview's partial map. */
export function toScoreMap(scores: number[] | ScoreMap): ScoreMap {
  return Array.isArray(scores) ? Object.fromEntries(scores.map((s, i) => [i, s])) : scores;
}
