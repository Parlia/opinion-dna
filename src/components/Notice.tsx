"use client";

import { useEffect, useState } from "react";

/** Messages other routes hand over in the URL. They used to go unshown. */
const NOTICES: Record<string, { kind: "ok" | "info"; text: string }> = {
  "purchase=cancelled": {
    kind: "info",
    text: "No payment was taken. Your answers and your free preview are saved.",
  },
  "invite=accepted": {
    kind: "ok",
    text: "You're connected. Finish the quiz and unlock your results, and the two of you can compare.",
  },
  "error=invalid_invite": {
    kind: "info",
    text: "That invite has been used or cancelled. If you already accepted it, you'll find it under Compare.",
  },
  "error=invite_expired": {
    kind: "info",
    text: "That invite has expired. Ask the person who sent it to invite you again.",
  },
  "error=invite_wrong_account": {
    kind: "info",
    text: "That invite went to a different email address. Sign out, then open the link again and use that address.",
  },
  "error=invite_self": {
    kind: "info",
    text: "That invite came from this account. Send the link to the person you want to compare with.",
  },
};

export function Notice() {
  const [notice, setNotice] = useState<(typeof NOTICES)[string] | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const key = Object.keys(NOTICES).find((k) => {
      const [param, value] = k.split("=");
      return url.searchParams.get(param) === value;
    });
    if (!key) return;
    // The URL is only readable in the browser, so this can't be initial state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice(NOTICES[key]);
    url.searchParams.delete(key.split("=")[0]);
    window.history.replaceState({}, "", url.pathname + url.search);
  }, []);

  if (!notice) return null;
  return (
    <div
      role="status"
      className={`mb-6 rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-4 ${
        notice.kind === "ok"
          ? "border-green-200 bg-green-50 text-green-900"
          : "border-[var(--border)] bg-white text-[var(--foreground)]"
      }`}
    >
      <span>{notice.text}</span>
      <button type="button" onClick={() => setNotice(null)} className="shrink-0 underline underline-offset-4">
        Close
      </button>
    </div>
  );
}
