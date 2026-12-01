"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getDilemma, saveDilemma } from "@/lib/storage";
import { usePoll } from "@/lib/usePoll";
import type { Dilemma, PollResults, Tool } from "@/lib/types";
import { ProsCons } from "@/components/ProsCons";
import { Weighted } from "@/components/Weighted";
import { Jury, pollPayload } from "@/components/Jury";
import { Decide } from "@/components/Decide";
import { DilemmaDetails } from "@/components/DilemmaDetails";
import { uploadMissingImages } from "@/lib/image";
import { MatrixTool } from "@/components/MatrixTool";
import { TreeTool } from "@/components/TreeTool";
import { ToolExample } from "@/components/ToolExamples";

const GROUPS: { name: string; box: string; heading: string; active: string; tools: { id: Tool; icon: string; label: string }[] }[] = [
  {
    name: "Decide myself",
    box: "bg-grape-soft",
    heading: "text-grape",
    active: "border-ink bg-grape text-white shadow-[2px_2px_0_0_var(--color-ink)]",
    tools: [
      { id: "proscons", icon: "👍", label: "Pros & Cons" },
      { id: "weighted", icon: "⚖️", label: "Weighted" },
      { id: "matrix", icon: "🎯", label: "2×2 Matrix" },
      { id: "tree", icon: "🌳", label: "Decision Tree" },
    ],
  },
  {
    name: "Ask friends",
    box: "bg-mint-soft",
    heading: "text-mint",
    active: "border-ink bg-mint text-white shadow-[2px_2px_0_0_var(--color-ink)]",
    tools: [{ id: "jury", icon: "💬", label: "Peer Review" }],
  },
];

/**
 * Keeps a live jury in step with the dilemma: when you add, rename, or remove
 * options or dealbreakers, push them to the poll (creator-only, via owner key).
 */
function useJurySync(
  d: Dilemma | null | undefined,
  server: PollResults | null,
  refresh: () => void,
  update: (p: Partial<Dilemma>) => void,
) {
  const [note, setNote] = useState<string | null>(null);
  const failed = useRef(false);

  // A photo added after sharing gets uploaded, then the sync below sends its id.
  const needsUpload = !!d?.poll?.ownerKey && !!d?.options.some((o) => o.image && !o.imageId);
  const uploading = useRef(false);
  useEffect(() => {
    if (!needsUpload || !d || uploading.current) return;
    uploading.current = true;
    uploadMissingImages(d.options)
      .then((options) => {
        // Merge by id in case options changed while uploading.
        const ids = new Map(options.map((o) => [o.id, o.imageId]));
        update({ options: d.options.map((o) => (o.imageId || !ids.get(o.id) ? o : { ...o, imageId: ids.get(o.id) })) });
      })
      .catch(() => setNote("Couldn't upload a photo for peer review."))
      .finally(() => {
        uploading.current = false;
      });
  }, [needsUpload, d, update]);

  const token = d?.poll?.token;
  const ownerKey = d?.poll?.ownerKey;
  const want = d ? pollPayload(d) : null;
  const wantSig = want?.options ? JSON.stringify(want) : null;
  const haveSig = server ? JSON.stringify({ options: server.options, dealbreakers: server.dealbreakers }) : null;

  useEffect(() => {
    if (!token || !ownerKey || !wantSig || !haveSig || wantSig === haveSig || failed.current || needsUpload) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/polls/${token}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownerKey, ...JSON.parse(wantSig) }),
        });
        if (!res.ok) {
          failed.current = true;
          setNote("Couldn't update peer review with your latest changes.");
          return;
        }
        setNote("✓ Peer review updated with your latest options.");
        refresh();
      } catch {
        setNote("Couldn't reach peer review. Will retry when you edit again.");
      }
    }, 700);
    return () => clearTimeout(t);
  }, [token, ownerKey, wantSig, haveSig, refresh, needsUpload]);

  const pending = d?.options.length === 1 && !!token ? "Add one more option to update peer review." : null;
  return pending ?? note;
}

const SELF_TOOLS: { id: Tool; icon: string; label: string; what: string; best: string }[] = [
  { id: "proscons", icon: "👍", label: "Pros & Cons", what: "List the good and bad of each option.", best: "Quick gut check. Good place to start." },
  { id: "weighted", icon: "⚖️", label: "Weighted", what: "Pick what matters, then score each option on it.", best: "Big choices with lots of factors." },
  { id: "matrix", icon: "🎯", label: "2×2 Matrix", what: "Drag options onto a grid, like cost vs. fun.", best: "Trade-offs between two things." },
  { id: "tree", icon: "🌳", label: "Decision Tree", what: "Follow each option to where it could lead.", best: "Choices with “what if” outcomes." },
];

/** First stop after creating a dilemma: decide alone, or straight to friends. */
function ChooseHow({ d, update }: { d: Dilemma; update: (p: Partial<Dilemma>) => void }) {
  const [self, setSelf] = useState(false);
  const pick = (tool: Tool) => update({ chooseHow: false, tool });

  if (self) {
    return (
      <section className="card space-y-4">
        <div>
          <button className="btn-ghost -ml-2 mb-1" onClick={() => setSelf(false)}>← Back</button>
          <h2 className="font-display text-xl font-semibold">Pick a way to think it through</h2>
          <p className="text-sm text-ink/80">
            Not sure? Start with Pros &amp; Cons. <span className="hidden sm:inline">Hover over a tool to see an example. </span>
            You can switch tools anytime, and your work is kept.
          </p>
        </div>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {SELF_TOOLS.map((t, i) => (
            <button
              key={t.id}
              onClick={() => pick(t.id)}
              className={`card-sub group p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--color-grape)] ${i === 0 ? "bg-grape-soft/40" : ""}`}
            >
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-sun text-lg" aria-hidden>{t.icon}</span>
                <span className="font-display text-lg font-semibold">{t.label}</span>
                {i === 0 && <span className="lab-label rounded border-[1.5px] border-ink bg-sun px-1.5 py-0.5 text-[10px] text-ink">Start here</span>}
              </div>
              <span className="mt-1 block text-sm text-ink/80">{t.what}</span>
              <span className="mt-0.5 block text-xs text-ink/70">Best for: {t.best}</span>
              {/* Example: always shown on phones (no hover), expands on hover/focus on bigger screens. */}
              <span className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out sm:grid-rows-[0fr] sm:group-hover:grid-rows-[1fr] sm:group-focus-visible:grid-rows-[1fr]">
                <span className="overflow-hidden">
                  <span className="block pt-3">
                    <ToolExample tool={t.id} />
                    <span className="mt-2 block text-sm font-semibold text-grape">Use {t.label} →</span>
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
        <button
          onClick={() => pick("jury")}
          className="group flex w-full flex-wrap items-center gap-3 rounded-lg border-2 border-ink bg-mint-soft p-3 text-left shadow-[3px_3px_0_0_var(--color-ink)] transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)]"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-white text-lg" aria-hidden>💬</span>
          <span className="min-w-0 flex-1">
            <span className="block font-display font-semibold">Rather ask friends? Try Peer Review</span>
            <span className="block text-sm text-ink/85">Send a link and they vote on their phones. You can use the tools above anytime too.</span>
          </span>
          <span className="text-sm font-semibold text-ink group-hover:underline">Get a share link →</span>
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div>
        <p className="lab-label"><span className="on-paper text-grape">Choose your method</span></p>
        <h2 className="font-display text-2xl font-bold"><span className="on-paper">How do you want to decide?</span></h2>
        <p className="note mt-1 text-sm">You can always do both. Start one way and switch whenever.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={() => setSelf(true)} className="card group text-left transition hover:-translate-y-1 hover:bg-grape-soft hover:shadow-[7px_7px_0_0_var(--color-ink)]">
          <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-grape-soft text-3xl shadow-[2px_2px_0_0_var(--color-ink)]" aria-hidden>🧠</span>
          <h3 className="mt-2 font-display text-lg font-semibold">Decide myself</h3>
          <p className="mt-1 text-sm text-ink/85">Weigh your {d.options.length} options with a simple tool like pros &amp; cons. Takes a few minutes.</p>
          <span className="mt-3 inline-block text-sm font-semibold text-grape group-hover:underline">Choose a tool →</span>
        </button>
        <button onClick={() => pick("jury")} className="card group text-left transition hover:-translate-y-1 hover:bg-mint-soft hover:shadow-[7px_7px_0_0_var(--color-ink)]">
          <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-mint-soft text-3xl shadow-[2px_2px_0_0_var(--color-ink)]" aria-hidden>💬</span>
          <h3 className="mt-2 font-display text-lg font-semibold">Ask my friends</h3>
          <p className="mt-1 text-sm text-ink/85">Get a link to text your friends. They vote on their phones, no account needed.</p>
          <span className="mt-3 inline-block text-sm font-semibold text-grape group-hover:underline">Get a share link →</span>
        </button>
      </div>
    </section>
  );
}

function NeedsOptions({ onJury }: { onJury: () => void }) {
  return (
    <div className="card space-y-3 text-center">
      <p className="font-display text-lg font-semibold">This tool compares options.</p>
      <p className="mx-auto max-w-md text-sm text-ink/80">
        Add at least two options in the box above, or ask your friends for ideas first.
      </p>
      <button className="btn-secondary" onClick={onJury}>Ask your peers for ideas →</button>
    </div>
  );
}

export default function Workspace() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Dilemma | null | undefined>(undefined);
  const poll = usePoll(d?.poll?.token);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setD(getDilemma(id) ?? null);
  }, [id]);

  const update = useCallback((patch: Partial<Dilemma>) => {
    setD((cur) => (cur ? saveDilemma({ ...cur, ...patch }) : cur));
  }, []);
  const syncNote = useJurySync(d, poll.data, poll.refresh, update);

  if (d === undefined) return null;
  if (d === null) {
    return (
      <div className="card mx-auto max-w-md space-y-3 text-center">
        <p className="font-display text-xl font-bold">We couldn&apos;t find that dilemma.</p>
        <p className="text-sm text-ink/80">Dilemmas are saved in the browser where you created them.</p>
        <Link href="/" className="btn-primary">Back home</Link>
      </div>
    );
  }

  const enoughOptions = d.options.length >= 2;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="btn-ghost -ml-2 mb-2 bg-paper/90">← All dilemmas</Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight"><span className="on-paper">{d.question}</span></h1>
          {/* Skip past the options card straight to the tools. */}
          <button
            className="btn-primary whitespace-nowrap"
            onClick={() => document.getElementById("tools")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
            {d.chooseHow && enoughOptions ? "Next: how to decide ↓" : "Next: the tools ↓"}
          </button>
        </div>
      </div>

      <DilemmaDetails d={d} update={update} />

      <div id="tools" className="scroll-mt-24 space-y-6">
      {d.chooseHow && enoughOptions ? (
        <ChooseHow d={d} update={update} />
      ) : (
      <>
      <nav aria-label="Tools" className="flex flex-wrap gap-3">
        {GROUPS.map((g) => (
          <div key={g.name} className={`rounded-xl border-2 border-ink p-1.5 shadow-[4px_4px_0_0_var(--color-ink)] ${g.box}`}>
            <div className={`lab-label px-2 pb-1 pt-0.5 ${g.heading}`}>{g.name}</div>
            <div className="flex flex-wrap gap-1">
              {g.tools.map((t) => (
                <button
                  key={t.id}
                  aria-current={d.tool === t.id ? "page" : undefined}
                  onClick={() => update({ tool: t.id })}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition ${
                    d.tool === t.id ? g.active : "border-transparent text-ink/85 hover:border-ink/30 hover:bg-white hover:text-ink"
                  }`}
                >
                  <span aria-hidden>{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {d.tool === "jury" ? (
        <Jury d={d} update={update} poll={poll} syncNote={syncNote} />
      ) : !enoughOptions ? (
        <NeedsOptions onJury={() => update({ tool: "jury" })} />
      ) : d.tool === "proscons" ? (
        <ProsCons d={d} update={update} />
      ) : d.tool === "matrix" ? (
        <MatrixTool d={d} update={update} />
      ) : d.tool === "tree" ? (
        <TreeTool d={d} update={update} />
      ) : (
        <Weighted d={d} update={update} />
      )}

      <Decide key={d.outcome?.decidedAt ?? "none"} d={d} update={update} poll={poll.data} />
      </>
      )}
      </div>
    </div>
  );
}
