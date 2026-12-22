"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AiProfileCard } from "@/components/AiProfileCard";
import { CopyBlock } from "@/components/CopyBlock";
import { toScoreMap, type ScoreMap } from "@/lib/ai-profile/profile";
import { RECIPES } from "@/lib/ai-profile/recipes";
import { AI_SETUP } from "@/lib/ai-profile/setup";

type State =
  | { status: "loading" | "error" | "none" }
  | { status: "ready"; scores: ScoreMap; unlocked: boolean };

/** Profile, where to paste it, and what to ask, in one place. */
export default function MyAiPage() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    fetch("/api/scores/me")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("scores"))))
      .then((data) => {
        if (data.status === "full") {
          setState({ status: "ready", scores: toScoreMap(data.scores), unlocked: true });
        } else if (data.status === "teaser") {
          setState({ status: "ready", scores: data.teaser.unlocked, unlocked: false });
        } else {
          setState({ status: "none" });
        }
      })
      .catch(() => setState({ status: "error" }));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">Your AI</h1>
      <p className="mt-1 mb-8 text-[var(--muted)]">
        Help ChatGPT, Claude or Gemini understand how you think.
      </p>

      {state.status === "loading" && (
        <div className="animate-pulse h-48 bg-[var(--beige-dark)] rounded-2xl" />
      )}
      {state.status === "error" && (
        <p role="alert" className="text-[var(--foreground)]">
          We couldn&apos;t load your results. Refresh the page to try again.
        </p>
      )}
      {state.status === "none" && (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-6">
          <p className="text-[var(--foreground)]">
            Finish the quiz and your AI profile will be here. It&apos;s free.
          </p>
          <Link
            href="/quiz"
            className="inline-block mt-4 px-5 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-medium"
          >
            Go to the Quiz
          </Link>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <AiProfileCard scores={state.scores} unlocked={state.unlocked} startOpen />

          <section id="setup" className="mb-12 scroll-mt-8">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Where to paste it</h2>
            <div className="mt-4 grid md:grid-cols-3 gap-4">
              {AI_SETUP.map((s) => (
                <div key={s.name} className="bg-white rounded-2xl border border-[var(--border)] p-5">
                  <h3 className="font-semibold">{s.name}</h3>
                  <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm leading-relaxed">
                    {s.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p className="mt-3 text-xs text-[var(--muted)]">{s.note}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Then ask it something real</h2>
            <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
              {RECIPES.length} prompts that make use of your profile. Fill in the parts in brackets.
            </p>
            <div className="space-y-3">
              {RECIPES.map((r) => (
                <details
                  key={r.id}
                  className="group bg-white rounded-2xl border border-[var(--border)] overflow-hidden"
                >
                  <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4">
                    <span>
                      <span className="font-medium text-[var(--foreground)]">{r.title}</span>
                      <span className="block mt-0.5 text-sm text-[var(--muted)]">{r.when}</span>
                    </span>
                    <span aria-hidden="true" className="text-xl text-[var(--muted)] transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5">
                    <CopyBlock text={r.prompt} label="Copy" />
                  </div>
                </details>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
