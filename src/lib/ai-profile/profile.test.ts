import { describe, it, expect } from "vitest";
import { ELEMENTS } from "@/lib/scoring/elements";
import {
  buildFullProfile,
  buildShortProfile,
  SENSITIVE_ELEMENTS,
  SHORT_PROFILE_LIMIT,
  toScoreMap,
} from "./profile";
import { SAMPLE_SCORES } from "./sample";

const all = (v: number) => toScoreMap(ELEMENTS.map(() => v));
const idx = (n: string) => ELEMENTS.findIndex((e) => e.name === n);

describe("AI profile", () => {
  it("finds every sensitive element by name", () => {
    expect(SENSITIVE_ELEMENTS.size).toBe(10);
    expect(SENSITIVE_ELEMENTS.has(-1)).toBe(false);
  });

  it("keeps the short version inside ChatGPT's smallest limit, whatever the scores", () => {
    for (const v of [0, 25, 50, 75, 100]) {
      expect(buildShortProfile(all(v)).length).toBeLessThanOrEqual(SHORT_PROFILE_LIMIT);
    }
    expect(buildShortProfile(SAMPLE_SCORES).length).toBeLessThanOrEqual(SHORT_PROFILE_LIMIT);
  });

  it("always asks for facts first and honest disagreement", () => {
    for (const text of [buildShortProfile(all(50)), buildFullProfile(all(50))]) {
      expect(text).toContain("Facts come first");
      expect(text).toContain("Tell me when I'm wrong");
    }
  });

  it("gives opposite advice for high and low scores", () => {
    const i = idx("Need for Cognition");
    expect(buildShortProfile({ [i]: 95 })).toContain("go into depth");
    expect(buildShortProfile({ [i]: 5 })).toContain("Answer first");
  });

  it("leaves sensitive scores out unless asked", () => {
    const names = [...SENSITIVE_ELEMENTS].map((i) => `- ${ELEMENTS[i].name}:`);
    const safe = buildFullProfile(all(90));
    const withThem = buildFullProfile(all(90), { includeSensitive: true });
    for (const n of names) {
      expect(safe).not.toContain(n);
      expect(withThem).toContain(n);
    }
  });

  it("only ever uses scores it was given", () => {
    const text = buildFullProfile({ 0: 90, 1: 20 });
    expect(text.match(/^- .*average/gm)).toHaveLength(2);
  });
});
