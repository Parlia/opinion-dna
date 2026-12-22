"use client";

import { useState } from "react";

/** A block of text with a Copy button. The text is selectable if copying fails. */
export function CopyBlock({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2500);
  }

  return (
    <div className="rounded-xl border border-border bg-white overflow-hidden">
      <pre className="px-5 py-4 text-sm leading-relaxed whitespace-pre-wrap break-words font-sans text-foreground max-h-96 overflow-y-auto">
        {text}
      </pre>
      <div className="border-t border-border bg-beige-light px-5 py-3 flex items-center justify-end">
        <button
          type="button"
          onClick={copy}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <span aria-live="polite">
            {state === "copied" ? "Copied" : state === "failed" ? "Select the text to copy" : label}
          </span>
        </button>
      </div>
    </div>
  );
}
