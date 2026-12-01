"use client";

import { useState } from "react";
import type { Dilemma, PollResults } from "@/lib/types";
import { buildDigest, digestHasData, digestSig } from "@/lib/digest";

/** "Sum up my thinking": an AI read on everything entered across the tools. */
export function AiTakeaway({ d, update, poll }: { d: Dilemma; update: (p: Partial<Dilemma>) => void; poll: PollResults | null }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const digest = buildDigest(d, poll);
  const sig = digestSig(digest);
  const ready = digestHasData(digest);
  const saved = d.takeaway;
  const stale = !!saved && saved.sig !== sig;

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(digest),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong.");
      update({ takeaway: { ...body, sig, at: new Date().toISOString() } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border-2 border-dashed border-grape bg-grape-soft/60 p-4" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold">✨ AI takeaway</h3>
        {saved && !loading && (
          <button className="btn-ghost text-grape" onClick={run}>
            ↻ {stale ? "Update with my changes" : "Refresh"}
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-3 space-y-2" aria-label="Summarizing">
          <p className="text-sm text-ink/80">Reading everything you filled in…</p>
          <div className="h-4 w-3/4 animate-pulse rounded bg-grape/15" />
          <div className="h-3 w-full animate-pulse rounded bg-grape/10" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-grape/10" />
        </div>
      ) : saved ? (
        <div className="mt-2 space-y-2">
          {stale && <p className="text-xs font-medium text-coral">You&apos;ve changed things since this was written.</p>}
          <p className="font-display text-lg font-semibold leading-snug">{saved.headline}</p>
          {saved.why.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink/80">
              {saved.why.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          )}
          {saved.tension && <p className="text-sm"><span className="font-semibold">The trade-off:</span> {saved.tension}</p>}
          {saved.question && <p className="text-sm"><span className="font-semibold">Ask yourself:</span> <em>{saved.question}</em></p>}
          {!saved.enoughData && (
            <p className="text-xs text-ink/80">This is an early read. Fill in another tool or ask friends for a sharper one.</p>
          )}
          <p className="text-xs text-ink/70">Based only on what you entered. AI can miss things, and you make the call.</p>
        </div>
      ) : (
        <div className="mt-1 space-y-3">
          <p className="text-sm text-ink/85">
            {ready
              ? "Get a quick read on everything you've filled in, across every tool and your friends' votes."
              : "Fill in any tool above (or get a few friend votes), and AI will sum up what it all points to."}
          </p>
          <button className="btn-primary" disabled={!ready} onClick={run}>✨ Sum up my thinking</button>
          <p className="text-xs text-ink/70">Sends what you&apos;ve entered to an AI model. Nothing is saved on our servers.</p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-coral">
          {error}{" "}
          <button className="underline" onClick={run}>Try again</button>
        </p>
      )}
    </div>
  );
}
