import { describe, it, expect } from "vitest";
import {
  HEARD_FROM_CHOICES,
  isHeardFromAnswer,
  readHeardFrom,
  shouldAskHeardFrom,
  shuffledChoices,
} from "./heard-from";

const NEW = "2026-12-28T09:00:00Z";

describe("heard-from", () => {
  it("asks new accounts once, and never existing ones", () => {
    expect(shouldAskHeardFrom({ created_at: NEW, app_metadata: { provider: "email" } })).toBe(true);
    expect(shouldAskHeardFrom({ created_at: "2026-12-16T09:00:00Z" })).toBe(false);
    for (const answer of ["tiktok", "skipped"]) {
      expect(shouldAskHeardFrom({ created_at: NEW, app_metadata: { heard_from: { answer } } })).toBe(false);
    }
    expect(shouldAskHeardFrom({ created_at: null })).toBe(false);
  });

  it("only accepts known answers", () => {
    expect(isHeardFromAnswer("ai")).toBe(true);
    expect(isHeardFromAnswer("skipped")).toBe(true);
    expect(isHeardFromAnswer("<script>")).toBe(false);
    expect(isHeardFromAnswer(null)).toBe(false);
    expect(readHeardFrom({ heard_from: { answer: "nope" } })).toBeNull();
    expect(readHeardFrom(undefined)).toBeNull();
  });

  it("shuffles without losing a choice and keeps 'Somewhere else' last", () => {
    const list = shuffledChoices(() => 0);
    expect(list.map((c) => c.value).sort()).toEqual(HEARD_FROM_CHOICES.map((c) => c.value).sort());
    expect(list.at(-1)?.value).toBe("other");
    expect(list[0].value).not.toBe(HEARD_FROM_CHOICES[0].value);
  });
});
