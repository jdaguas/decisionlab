"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDilemma, listDilemmas } from "@/lib/storage";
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
            {dilemmas.map((d) => (
              <li key={d.id} className="card flex flex-col gap-3">
                <Link href={`/d/${d.id}`} className="font-display text-lg font-bold hover:text-grape">
                  {d.question}
                </Link>
                <div className="flex flex-wrap gap-2">
                  {d.options.map((o) => (
                    <span key={o.id} className="chip bg-white text-xs">
                      {o.label}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between text-sm text-ink/80">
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
                  <button
                    className="btn-ghost"
                    onClick={() => {
                      if (confirm("Delete this dilemma?")) {
                        deleteDilemma(d.id);
                        setDilemmas(listDilemmas());
                      }
                    }}
                  >
                    Delete
                  </button>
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
