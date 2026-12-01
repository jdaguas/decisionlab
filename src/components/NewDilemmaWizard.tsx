"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveDilemma, uid } from "@/lib/storage";
import type { Dilemma } from "@/lib/types";
import { nameFromUrl, parseOptionText, safeUrl } from "@/lib/links";
import { nextPhotoLabel, PhotoPicker } from "./DilemmaDetails";

const MAX_OPTIONS = 6;
/** One option box in the wizard: a name, an optional link, and/or a photo. */
type Slot = { key: string; text: string; link?: string; image?: string };

/** Is this text just a link, with nothing else? */
const isBareLink = (t: string) => { const p = parseOptionText(t); return !!p.url && !t.trim().includes(" "); };
import { isUsefulDrag, readTransfer, type Dropped } from "@/lib/drop";

const EXAMPLES = [
  "Should I go to the concert Wednesday even though my project is due Friday?",
  "Where should we get dinner tonight?",
  "Which apartment should I take?",
];
const DEALBREAKER_IDEAS = ["Has to fit my budget", "Can't miss a deadline", "Has to work for everyone", "Nothing I'd regret tomorrow"];
const STEPS = ["Dilemma", "Options", "Dealbreakers"] as const;

/** One text box: type, press Enter, it becomes a removable chip. Nothing is pre-filled. */
function ChipInput({
  items, setItems, draft, setDraft, placeholder, max, maxLength, label, suggestions, display = (v) => v, cards = false, images = {}, extra, onPasteItems,
}: {
  items: string[];
  setItems: (v: string[]) => void;
  draft: string;
  setDraft: (v: string) => void;
  placeholder: string;
  max: number;
  maxLength: number;
  label: string;
  suggestions: string[];
  /** How to display an item (e.g. strip a pasted link down to its name). */
  display?: (v: string) => string;
  /** Show items as roomy cards (options) instead of small chips (dealbreakers). */
  cards?: boolean;
  /** Photos by item text, shown on cards. */
  images?: Record<string, string>;
  /** Extra control under the input (e.g. "Add photos"). */
  extra?: React.ReactNode;
  /** Called when a photo (not text) is pasted into the box. */
  onPasteItems?: (items: Dropped[]) => void;
}) {
  const has = (v: string) => items.some((x) => x.toLowerCase() === v.toLowerCase());
  const add = (v: string) => {
    const t = v.trim();
    if (!t || has(t) || items.length >= max) return;
    setItems([...items, t]);
    setDraft("");
  };
  const open = suggestions.filter((x) => !has(x));
  return (
    <div className="space-y-3">
      {items.length > 0 && cards && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((v) => {
            const shown = display(v);
            const linked = shown.endsWith(" 🔗");
            return (
              <li key={v} title={v} className="relative flex min-h-20 flex-col justify-between gap-2 rounded-lg border border-ink/10 bg-white p-4">
                {images[v] && (
                  // eslint-disable-next-line @next/next/no-img-element -- local data: URL preview
                  <img src={images[v]} alt={v} className="-mx-1 -mt-1 aspect-[4/3] w-[calc(100%+0.5rem)] rounded-md object-cover" />
                )}
                <button
                  className={`absolute top-2 right-2 z-10 rounded px-1.5 hover:text-ink ${images[v] ? "bg-white/90 text-ink/80 shadow-sm" : "text-ink/45 hover:bg-ink/5"}`}
                  aria-label={`Remove ${label.toLowerCase()} ${v}`}
                  onClick={() => setItems(items.filter((x) => x !== v))}
                >
                  ✕
                </button>
                <span className="pr-6 font-display text-lg font-semibold leading-snug">{linked ? shown.slice(0, -3) : shown}</span>
                {linked && <span className="text-xs font-medium text-grape">🔗 Link attached</span>}
              </li>
            );
          })}
        </ul>
      )}
      {items.length > 0 && !cards && (
        <div className="flex flex-wrap gap-2">
          {items.map((v) => (
            <span key={v} className="chip gap-1 bg-white pr-1" title={v}>
              {display(v)}
              <button
                className="rounded px-1 text-ink/60 hover:bg-ink/5 hover:text-ink"
                aria-label={`Remove ${label.toLowerCase()} ${v}`}
                onClick={() => setItems(items.filter((x) => x !== v))}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
      {items.length < max && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add(draft);
          }}
        >
          <input
            autoFocus
            aria-label={`Add ${label.toLowerCase()}`}
            className="input"
            maxLength={maxLength}
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={async (e) => {
              if (!onPasteItems || ![...e.clipboardData.files].some((f) => f.type.startsWith("image/"))) return;
              e.preventDefault();
              onPasteItems(await readTransfer(e.clipboardData));
            }}
          />
          <button type="submit" className="btn-secondary shrink-0" disabled={!draft.trim()}>
            Add
          </button>
        </form>
      )}
      {extra && items.length < max && extra}
      {open.length > 0 && items.length < max && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink/60">Suggestions:</span>
          {open.map((x) => (
            <button key={x} className="chip border-dashed bg-white text-xs text-ink/80 hover:bg-grape-soft hover:text-ink" onClick={() => add(x)}>
              + {x}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Photo icon with a plus: "add a photo here", without any words. */
function AddPhotoIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="7" width="20" height="17" rx="2.5" />
      <circle cx="9.5" cy="13" r="2" />
      <path d="m3.5 22 6-6 4 4 3-3 6.5 6.5" />
      <path d="M26 3v8M22 7h8" />
    </svg>
  );
}

function OptionSlot({
  index, slot, canRemove, onChange, onRemove, onEnter, onPastePhotos,
}: {
  index: number;
  slot: Slot;
  canRemove: boolean;
  onChange: (patch: Partial<Slot>) => void;
  onRemove: () => void;
  onEnter: () => void;
  onPastePhotos: (items: Dropped[]) => void;
}) {
  const badLink = !!slot.link?.trim() && !safeUrl(slot.link);
  const name = `option ${index + 1}`;
  return (
    <li className="card-sub relative flex items-center gap-3 p-2.5 transition focus-within:shadow-[4px_4px_0_0_var(--color-mint)] sm:flex-col sm:items-stretch sm:p-3">
      <span className="lab-label absolute -top-2.5 left-3 rounded border-[1.5px] border-ink bg-white px-1.5 text-[10px] text-ink/85">Option {String.fromCharCode(65 + index)}</span>
      <div className="relative shrink-0">
        <PhotoPicker
          label={slot.image ? `Change photo for ${name}` : `Add a photo to ${name}`}
          onPhotos={([img]) => onChange({ image: img })}
          className="group block"
        >
          {slot.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data: URL preview
            <img src={slot.image} alt="" className="h-16 w-16 rounded-md object-cover sm:aspect-[4/3] sm:h-auto sm:w-full" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-md border-2 border-dashed border-ink/15 bg-paper text-ink/55 transition group-hover:border-grape group-hover:bg-grape-soft/40 group-hover:text-grape sm:aspect-[4/3] sm:h-auto sm:w-full">
              <AddPhotoIcon className="h-7 w-7 sm:h-9 sm:w-9" />
            </span>
          )}
        </PhotoPicker>
        {slot.image && (
          <button
            className="absolute right-1 bottom-1 rounded bg-white/90 px-1.5 text-xs font-medium text-ink/85 shadow-sm hover:text-coral"
            aria-label={`Remove photo from ${name}`}
            onClick={() => onChange({ image: undefined })}
          >
            ✕
          </button>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <input
          data-slot={index}
          autoFocus={index === 0}
          aria-label={`Option ${index + 1} name`}
          className="input font-medium"
          maxLength={600}
          placeholder={slot.image || slot.link?.trim() ? "Name it" : `Option ${index + 1}`}
          value={slot.text}
          onChange={(e) => onChange({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onEnter();
            }
          }}
          onPaste={async (e) => {
            // A bare link pasted into the name box goes to the link box instead.
            const pasted = e.clipboardData.getData("text/plain").trim();
            if (pasted && isBareLink(pasted) && !slot.link?.trim()) {
              e.preventDefault();
              onChange({ link: pasted });
              return;
            }
            if (![...e.clipboardData.files].some((f) => f.type.startsWith("image/"))) return;
            e.preventDefault();
            onPastePhotos(await readTransfer(e.clipboardData));
          }}
        />
        <div className="relative mt-1.5">
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-xs">🔗</span>
          <input
            aria-label={`Option ${index + 1} link (optional)`}
            className={`input py-1 pl-7 text-xs ${badLink ? "border-coral" : ""}`}
            maxLength={500}
            inputMode="url"
            placeholder="Link (optional)"
            value={slot.link ?? ""}
            onChange={(e) => onChange({ link: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onEnter();
              }
            }}
          />
        </div>
        {badLink && <p className="mt-1 text-xs text-coral">Not a web link. Try https://…</p>}
      </div>
      {canRemove && (
        <button
          className="absolute -top-2 -right-2 z-10 grid h-6 w-6 place-items-center rounded-full border border-ink/15 bg-white text-xs text-ink/70 shadow-sm hover:border-coral hover:text-coral"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
        >
          ✕
        </button>
      )}
    </li>
  );
}

/** "Should I…?" / "Is it…?" questions get Yes / No suggested. */
function isYesNo(q: string) {
  return /^(should|is|are|do|does|did|can|could|would|will|am)\b/i.test(q.trim());
}

export function NewDilemmaWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [question, setQuestion] = useState("");
  const [slots, setSlots] = useState<Slot[]>(() => ["s0", "s1", "s2"].map((key) => ({ key, text: "" })));
  const [dealbreakers, setDealbreakers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [dbDraft, setDbDraft] = useState("");
  const [dropping, setDropping] = useState(false);

  /** Dropped/pasted photos, links, or text fill the empty boxes first, then add new ones (6 max). */
  const addItems = (items: Dropped[]) => {
    setSlots((cur) => {
      const out = [...cur];
      for (const it of items) {
        const text = it.kind === "text" ? it.text.trim().slice(0, 600) : "";
        const fill: Partial<Slot> =
          it.kind === "photo" ? { image: it.image, ...(it.url ? { link: it.url } : {}) } : isBareLink(text) ? { link: text } : { text };
        if (it.kind !== "photo" && !fill.text && !fill.link) continue;
        const empty = out.findIndex((x) => !x.text.trim() && !x.image && !x.link?.trim());
        if (empty >= 0) out[empty] = { ...out[empty], ...fill };
        else if (out.length < MAX_OPTIONS) out.push({ key: uid(), text: "", ...fill });
      }
      return out;
    });
  };

  const filled = slots.filter((s) => s.text.trim() || s.image || s.link?.trim());
  const filledDb = (() => {
    // Whatever is still typed in the box counts too, so clicking Next never loses it.
    const t = dbDraft.trim();
    return t && dealbreakers.length < 6 && !dealbreakers.some((x) => x.toLowerCase() === t.toLowerCase()) ? [...dealbreakers, t] : dealbreakers;
  })();

  /** Boxes → options. A photo with no name gets "Option A", "Option B"… */
  function toOptions() {
    const taken: string[] = [];
    return filled.map((s) => {
      // The name box can still hold "Name https://…"; a link in the link box wins.
      const parsed: { label: string; url?: string } = s.text.trim() ? parseOptionText(s.text) : { label: "" };
      const url = safeUrl(s.link) ?? parsed.url;
      const label = parsed.label || (url && !s.image ? nameFromUrl(url) : nextPhotoLabel(taken));
      taken.push(label);
      return { id: uid(), label, ...(url ? { url } : {}), ...(s.image ? { image: s.image } : {}) };
    });
  }

  function next() {
    setError(null);
    if (step === 0 && !question.trim()) return setError("Write down your dilemma first.");
    if (step === 1) {
      if (filled.some((s) => s.link?.trim() && !safeUrl(s.link))) return setError("One of the links isn't a web link. Fix it or clear it.");
      if (filled.length === 1) return setError("Add a second option, or clear this one to just gather opinions from friends.");
      const labels = toOptions().map((o) => o.label.toLowerCase());
      if (new Set(labels).size < labels.length) return setError("Two of your options have the same name.");
    }
    if (step < 2) setStep(step + 1);
    else create();
  }

  function create() {
    const now = new Date().toISOString();
    const d: Dilemma = {
      id: uid(),
      question: question.trim(),
      options: toOptions(),
      dealbreakers: filledDb.map((text) => ({ id: uid(), text })),
      fails: {},
      factors: [],
      criteria: [],
      scores: {},
      matrices: [],
      tree: {},
      // No options yet? Start where you can actually do something: asking friends.
      // Otherwise, ask first whether to decide yourself or ask friends.
      tool: filled.length ? "proscons" : "jury",
      ...(filled.length ? { chooseHow: true } : {}),
      createdAt: now,
      updatedAt: now,
    };
    saveDilemma(d);
    router.push(`/d/${d.id}`);
  }

  return (
    <div className="card space-y-5">
      <ol className="lab-label flex flex-wrap items-center gap-2 text-ink/70">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <button
              disabled={i > step}
              onClick={() => setStep(i)}
              className={`flex items-center gap-1.5 ${i === step ? "text-ink" : i < step ? "hover:text-ink" : ""}`}
            >
              <span className={`grid h-6 w-6 place-items-center rounded-full border-2 border-ink font-mono text-[10px] font-bold ${i <= step ? "bg-grape text-white" : "bg-white text-ink/70"}`}>
                {i < step ? "✓" : i + 1}
              </span>
              {s}
              {i > 0 && <span className="hidden font-normal text-ink/60 sm:inline">(optional)</span>}
            </button>
            {i < STEPS.length - 1 && <span className="h-0.5 w-4 bg-ink/30 sm:w-6" />}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-3">
          <label htmlFor="q" className="block font-display text-xl font-semibold">What are you trying to decide?</label>
          <textarea
            id="q" rows={2} maxLength={200} autoFocus
            className="input resize-none text-lg"
            placeholder="Should I…? Where should we…? Which one…?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                next();
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink/70">Try one:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} className="chip bg-white text-left text-xs hover:bg-grape-soft" onClick={() => setQuestion(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 1 && (
        <div
          className={`relative -m-2 space-y-4 rounded-lg p-2 transition ${dropping ? "bg-grape-soft/40 outline-2 outline-dashed outline-grape" : ""}`}
          onDragOver={(e) => {
            if (!isUsefulDrag(e.dataTransfer)) return;
            e.preventDefault();
            setDropping(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropping(false);
          }}
          onDrop={async (e) => {
            e.preventDefault();
            setDropping(false);
            addItems(await readTransfer(e.dataTransfer));
          }}
        >
          {dropping && (
            <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-lg text-sm font-semibold text-grape">
              <span className="rounded-md bg-white px-3 py-1.5 shadow-sm">Drop photos or links to add them as options</span>
            </div>
          )}
          <div>
            <h2 className="font-display text-xl font-semibold">What are your options?</h2>
            <p className="text-sm text-ink/80">Give each one a name, plus a link or photo if you like. Blank boxes are skipped.</p>
          </div>
          {isYesNo(question) && slots.every((s) => !s.text.trim() && !s.image) && (
            <button
              className="chip border-dashed bg-white text-xs text-ink/85 hover:bg-grape-soft hover:text-ink"
              onClick={() => setSlots([{ key: uid(), text: "Yes" }, { key: uid(), text: "No" }])}
            >
              + Just Yes / No
            </button>
          )}
          <ul className="grid grid-cols-1 gap-x-4 gap-y-6 pt-2 sm:grid-cols-3">
            {slots.map((s, i) => (
              <OptionSlot
                key={s.key}
                index={i}
                slot={s}
                canRemove={slots.length > 2}
                onChange={(patch) => setSlots((cur) => cur.map((x) => (x.key === s.key ? { ...x, ...patch } : x)))}
                onRemove={() => setSlots((cur) => cur.filter((x) => x.key !== s.key))}
                onEnter={() => {
                  const nextInput = document.querySelector<HTMLInputElement>(`[data-slot="${i + 1}"]`);
                  if (nextInput) nextInput.focus();
                  else next();
                }}
                onPastePhotos={addItems}
              />
            ))}
            {slots.length < MAX_OPTIONS && (
              <li>
                <button
                  className="flex h-full min-h-16 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink/15 p-3 text-sm font-medium text-ink/70 transition hover:border-grape hover:bg-grape-soft/40 hover:text-grape"
                  onClick={() => {
                    setSlots((cur) => [...cur, { key: uid(), text: "" }]);
                    setTimeout(() => document.querySelector<HTMLInputElement>(`[data-slot="${slots.length}"]`)?.focus());
                  }}
                >
                  <span className="text-xl leading-none">+</span> Add an option
                </button>
              </li>
            )}
          </ul>
          <p className="text-xs text-ink/70">
            Tip: paste a link (Zillow, a menu…) into a box and we&apos;ll keep it with that option. Don&apos;t have options
            yet? Leave them blank and your friends can suggest some.
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Any dealbreakers?</h2>
            <p className="text-sm text-ink/80">
              Things that are non-negotiable. Any option that breaks one gets ruled out, in every tool.
            </p>
          </div>
          <ChipInput
            items={dealbreakers}
            setItems={setDealbreakers}
            draft={dbDraft}
            setDraft={setDbDraft}
            max={6}
            maxLength={100}
            label="Dealbreaker"
            placeholder={dealbreakers.length ? "Another dealbreaker…" : "Type one, e.g. Can't miss the Friday deadline, and press Enter"}
            suggestions={DEALBREAKER_IDEAS}
          />
        </div>
      )}

      {error && <p role="status" className="text-sm font-medium text-coral">{error}</p>}

      <div className="flex items-center justify-between border-t border-ink/10 pt-4">
        {step > 0 ? (
          <button className="btn-ghost whitespace-nowrap" onClick={() => { setError(null); setStep(step - 1); }}>← Back</button>
        ) : <span />}
        <div className="flex items-center gap-2">
          {step === 1 && !filled.length && (
            <span className="hidden text-xs text-ink/70 sm:inline">No options: you&apos;ll gather opinions first</span>
          )}
          <button className="btn-primary whitespace-nowrap" onClick={next}>
            {step === 2 ? "Open the lab →" : step === 1 && !filled.length ? "Skip →" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
