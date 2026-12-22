/**
 * "How did you find us?" Asked once, before the first quiz question.
 *
 * This is what the person says, kept apart from the first-touch channel in
 * attribution.ts, which is what their browser told us. Neither overwrites the
 * other. The answer lives in the auth user's app_metadata, which only the
 * service role can write, so it needs no migration and can't be edited from
 * the browser.
 */

/** Accounts created before this were never asked, and never will be. */
export const HEARD_FROM_SINCE = "2026-12-22T00:00:00Z";

export const HEARD_FROM_CHOICES = [
  { value: "friend", label: "A friend sent me" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "search", label: "Google or another search" },
  { value: "ai", label: "ChatGPT or another AI" },
  { value: "press", label: "A podcast or article" },
  { value: "other", label: "Somewhere else" },
] as const;

export const HEARD_FROM_SKIPPED = "skipped";

const VALUES = new Set<string>([
  ...HEARD_FROM_CHOICES.map((c) => c.value),
  HEARD_FROM_SKIPPED,
]);

export function isHeardFromAnswer(v: unknown): v is string {
  return typeof v === "string" && VALUES.has(v);
}

/** Read a stored answer out of app_metadata, or null if there isn't one. */
export function readHeardFrom(appMetadata: unknown): string | null {
  const entry = (appMetadata as { heard_from?: { answer?: unknown } } | null | undefined)
    ?.heard_from;
  return isHeardFromAnswer(entry?.answer) ? entry.answer : null;
}

export function shouldAskHeardFrom(user: {
  created_at?: string | null;
  app_metadata?: unknown;
}): boolean {
  if (readHeardFrom(user.app_metadata)) return false;
  const created = new Date(user.created_at ?? "").getTime();
  return Number.isFinite(created) && created >= Date.parse(HEARD_FROM_SINCE);
}

/** Random order, except "Somewhere else", which stays last. */
export function shuffledChoices(random: () => number = Math.random) {
  const list = HEARD_FROM_CHOICES.filter((c) => c.value !== "other");
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return [...list, HEARD_FROM_CHOICES[HEARD_FROM_CHOICES.length - 1]];
}
