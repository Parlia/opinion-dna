"use client";

import { useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { CopyBlock } from "@/components/CopyBlock";
import { buildFullProfile, buildShortProfile, type ScoreMap } from "@/lib/ai-profile/profile";

/** "Share this with your AI" on /scores. Everything happens in the browser. */
export function AiProfileCard({
  scores,
  unlocked,
  startOpen = false,
}: {
  scores: ScoreMap;
  unlocked: boolean;
  /** True on /my-ai, where the links to setup and prompts would point at themselves. */
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [version, setVersion] = useState<"short" | "full">("short");
  const [sensitive, setSensitive] = useState(false);
  const text =
    version === "short"
      ? buildShortProfile(scores)
      : buildFullProfile(scores, { includeSensitive: sensitive });

  return (
    <section id="your-ai" className="mb-10 rounded-2xl border border-[var(--border)] bg-white p-6">
      <div className="sm:flex sm:items-start sm:justify-between sm:gap-8">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Share this with your AI</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your results, written as instructions for ChatGPT, Claude or Gemini. Copy it, paste it
            in, and its answers can suit how you think.
          </p>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              track("ai_profile_opened", { unlocked });
            }}
            className="mt-4 sm:mt-0 shrink-0 px-5 py-2.5 rounded-xl border border-[var(--primary)] text-[var(--primary)] text-sm font-medium hover:bg-[var(--primary-light)] transition-colors"
          >
            Show my AI profile
          </button>
        )}
      </div>

      {open && (
        <div className="mt-5">
          {unlocked && (
            <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Version">
              {(["short", "full"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={version === v}
                  onClick={() => setVersion(v)}
                  className={`px-3 py-1.5 rounded-lg text-sm ${
                    version === v
                      ? "bg-[var(--primary-light)] text-[var(--primary)] font-medium"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {v === "short" ? "Short, for settings" : "Full, with scores"}
                </button>
              ))}
              {version === "full" && (
                <label className="ml-auto flex items-center gap-2 text-sm text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={sensitive}
                    onChange={(e) => setSensitive(e.target.checked)}
                  />
                  Include 10 sensitive scores
                </label>
              )}
            </div>
          )}
          <CopyBlock text={text} label="Copy my AI profile" />
          <p className="mt-3 text-sm text-[var(--muted)]">
            {unlocked
              ? "Sensitive scores, such as the Dark Triad, stay out unless you add them. "
              : "This version uses your 8 free scores. Unlocking adds the values and thinking-style scores that shape most of the advice. "}
            {!startOpen && (
              <Link href="/my-ai#setup" className="text-[var(--primary)] underline underline-offset-4">
                Where to paste it, and 10 things to ask
              </Link>
            )}
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            We don&apos;t send this anywhere. Once you paste it, that company&apos;s privacy policy
            applies.
          </p>
        </div>
      )}
    </section>
  );
}
