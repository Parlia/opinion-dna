"use client";

import { useState } from "react";
import { HEARD_FROM_SKIPPED, shuffledChoices } from "@/lib/heard-from";

/** One optional question before the quiz. Saving never holds anyone up. */
export function HeardFromQuestion({ onDone }: { onDone: () => void }) {
  const [choices] = useState(() => shuffledChoices());

  function answer(value: string) {
    fetch("/api/heard-from", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: value }),
      keepalive: true,
    }).catch(() => {
      /* the quiz matters more than this answer */
    });
    onDone();
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl text-center">
        <h1 className="text-2xl sm:text-3xl font-medium text-[var(--foreground)]">
          How did you find us?
        </h1>
        <p className="mt-2 text-[var(--muted)]">One quick question, then the quiz.</p>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {choices.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => answer(c.value)}
              className={`px-4 py-3 rounded-xl border border-[var(--border)] bg-white text-[var(--foreground)] hover:border-[var(--primary)] hover:bg-[var(--primary-light)] transition-colors ${
                c.value === "other" ? "sm:col-span-2" : ""
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => answer(HEARD_FROM_SKIPPED)}
          className="mt-6 px-4 py-2 text-[var(--muted)] underline underline-offset-4 hover:text-[var(--foreground)] transition-colors"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
