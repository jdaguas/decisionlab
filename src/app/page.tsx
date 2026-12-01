"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDilemma, listDilemmas, saveDilemma } from "@/lib/storage";
import { labelOf } from "@/lib/analysis";
import type { Dilemma } from "@/lib/types";
import { NewDilemmaWizard } from "@/components/NewDilemmaWizard";

export default function Home() {
  const [dilemmas, setDilemmas] = useState<Dilemma[] | null>(null);

  useEffect(() => {
    // localStorage is only available after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDilemmas(listDilemmas());
  }, []);

  return (
    <div className="space-y-10">
      <section className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-3 text-center">
          <div aria-hidden className="flex items-end justify-center gap-3 text-4xl">
            <span className="wobble">🧪</span>
            <span className="relative">
              ⚗️
              <span className="bubble -top-1 left-[40%] h-2 w-2 border border-ink bg-mint-soft" />
              <span className="bubble -top-1 left-[60%] h-1.5 w-1.5 border border-ink bg-mint-soft [animation-delay:1.1s]" />
            </span>
            <span className="wobble [animation-delay:1.5s]">🔬</span>
          </div>
          <p className="lab-label inline-block rounded-md border-2 border-ink bg-sun px-2 py-0.5 shadow-[2px_2px_0_0_var(--color-ink)]">Experiment № 001 · your dilemma</p>
          <h1 className="isolate font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Too complicated for a coin flip.{" "}
            <span className="relative whitespace-nowrap text-grape">
              <span aria-hidden className="absolute inset-x-0 bottom-1 -z-10 h-3 -rotate-1 bg-sun/80 sm:h-4" />
              Too silly
            </span>{" "}
            <span className="text-grape">for a spreadsheet.</span>
          </h1>
          <p className="note mx-auto">
            Describe it once, then try it through pros &amp; cons, a weighted comparison, or peer review from friends.
            You still make the call.
          </p>
        </div>
        <NewDilemmaWizard />
      </section>

      {dilemmas && dilemmas.length > 0 && (
      <section>
        <h2 className="mb-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><span className="on-paper">🧫 Your experiments</span></h2>
        <p className="note mb-3 text-sm">Saved in this browser.</p>
        {(
          <ul className="grid gap-4 sm:grid-cols-2">
            {/* Completed ones sink to the bottom. */}
            {[...dilemmas].sort((a, b) => Number(!!a.completedAt) - Number(!!b.completedAt)).map((d) => (
              <li
                key={d.id}
                className={`card flex flex-col gap-3 transition ${d.completedAt ? "border-ink/40 bg-paper opacity-70 shadow-[5px_5px_0_0_rgba(29,26,43,0.35)] grayscale" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/d/${d.id}`} className={`font-display text-lg font-bold hover:text-grape ${d.completedAt ? "text-ink/70 line-through decoration-2" : ""}`}>
                    {d.question}
                  </Link>
                  {d.completedAt && (
                    <span className="lab-label shrink-0 rounded border-[1.5px] border-ink/60 bg-white px-1.5 py-0.5 text-[10px] text-ink/80">Complete</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {d.options.map((o) => (
                    <span key={o.id} className="chip bg-white text-xs">
                      {o.label}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 text-sm text-ink/80">
                  <span>
                    {d.outcome ? (
                      <>✅ Decided: <strong className="text-ink">{labelOf(d.options, d.outcome.optionId)}</strong></>
                    ) : !d.options.length ? (
                      "💬 Gathering opinions"
                    ) : d.poll ? (
                      "🧪 In peer review"
                    ) : (
                      "🧠 Thinking it through"
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <button
                      className={`inline-flex h-8 items-center rounded-md border-[1.5px] px-2.5 text-xs font-semibold transition ${
                        d.completedAt ? "border-ink/40 bg-white text-ink/80 hover:border-ink" : "border-ink bg-mint-soft text-ink shadow-[2px_2px_0_0_var(--color-ink)] hover:bg-mint hover:text-white"
                      }`}
                      onClick={() => {
                        const { completedAt: _c, ...rest } = d;
                        void _c;
                        saveDilemma(d.completedAt ? rest : { ...d, completedAt: new Date().toISOString() });
                        setDilemmas(listDilemmas());
                      }}
                    >
                      {d.completedAt ? "↺ Reopen" : "✓ Mark complete"}
                    </button>
                    <button
                      className="grid h-8 w-8 place-items-center rounded-md border-[1.5px] border-ink bg-white text-sm shadow-[2px_2px_0_0_var(--color-ink)] transition hover:bg-coral-soft"
                      aria-label={`Delete “${d.question}”`}
                      title="Delete"
                      onClick={() => {
                        if (confirm("Delete this dilemma?")) {
                          deleteDilemma(d.id);
                          setDilemmas(listDilemmas());
                        }
                      }}
                    >
                      🗑️
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  );
}
