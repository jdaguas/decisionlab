import type { Tool } from "@/lib/types";

/*
 * Tiny worked examples for the tool picker, all on the same made-up dilemma
 * ("Apartment A or B?") so people can compare what each tool feels like.
 * Spans only: these render inside a <button>.
 */

const Dots = ({ n }: { n: number }) => (
  <span className="font-mono tracking-tighter">
    {"●".repeat(n)}
    <span className="text-ink/20">{"●".repeat(3 - n)}</span>
  </span>
);

function ProsConsExample() {
  const rows = [
    { name: "Apt A", score: "+2", pros: [["Close to campus", 3]], cons: [["Tiny kitchen", 1]] },
    { name: "Apt B", score: "−1", pros: [["Cheaper", 2]], cons: [["45 min commute", 3]] },
  ] as const;
  return (
    <span className="grid grid-cols-2 gap-2">
      {rows.map((r) => (
        <span key={r.name} className="block rounded-md border border-ink/10 bg-white p-2">
          <span className="flex items-center justify-between font-semibold">
            {r.name}
            <span className={`rounded px-1 ${r.score.startsWith("+") ? "bg-mint-soft" : "bg-coral-soft"}`}>{r.score}</span>
          </span>
          {r.pros.map(([t, w]) => (
            <span key={t} className="mt-1 flex justify-between gap-1 text-mint"><span>👍 {t}</span><Dots n={w} /></span>
          ))}
          {r.cons.map(([t, w]) => (
            <span key={t} className="flex justify-between gap-1 text-coral"><span>👎 {t}</span><Dots n={w} /></span>
          ))}
        </span>
      ))}
    </span>
  );
}

function WeightedExample() {
  const crit = [
    { label: "Cost", w: 5, a: 2, b: 5 },
    { label: "Commute", w: 3, a: 5, b: 1 },
    { label: "Space", w: 1, a: 3, b: 4 },
  ];
  const total = (k: "a" | "b") => crit.reduce((s, c) => s + c.w * c[k], 0);
  return (
    <span className="block rounded-md border border-ink/10 bg-white p-2">
      <span className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 gap-y-0.5">
        <span className="text-ink/50">Matters…</span>
        <span className="text-ink/50">how much</span>
        <span className="font-semibold">A</span>
        <span className="font-semibold">B</span>
        {crit.map((c) => (
          <span key={c.label} className="contents">
            <span>{c.label}</span>
            <span className="text-grape">×{c.w}</span>
            <span>{c.a}/5</span>
            <span>{c.b}/5</span>
          </span>
        ))}
        <span className="col-span-2 border-t border-ink/10 pt-0.5 font-semibold">Total</span>
        <span className="border-t border-ink/10 pt-0.5">{total("a")}</span>
        <span className="border-t border-ink/10 pt-0.5 font-semibold text-mint">{total("b")} ✓</span>
      </span>
      <span className="mt-1 block text-ink/50">Cost matters most, so cheaper B edges ahead.</span>
    </span>
  );
}

function MatrixExample() {
  return (
    <span className="flex items-stretch gap-2">
      <span className="flex items-center text-ink/50 [writing-mode:vertical-rl] rotate-180">Fun ↑</span>
      <span className="relative grid h-24 flex-1 grid-cols-2 grid-rows-2 overflow-hidden rounded-md border border-ink/10 bg-white">
        <span className="border-r border-b border-ink/10 p-1 text-ink/40">Splurge</span>
        <span className="border-b border-ink/10 bg-mint-soft/60 p-1 text-right font-semibold text-mint">Sweet spot</span>
        <span className="border-r border-ink/10 p-1 text-ink/40">Skip it</span>
        <span className="p-1 text-right text-ink/40">Budget pick</span>
        <span className="absolute top-[30%] left-[72%] rounded-full bg-grape px-1.5 text-white">A</span>
        <span className="absolute top-[62%] left-[30%] rounded-full bg-ink/60 px-1.5 text-white">B</span>
      </span>
      <span className="sr-only">Horizontal axis: cheaper to the right.</span>
      <span className="self-end text-ink/50">Cheap →</span>
    </span>
  );
}

function TreeExample() {
  const row = (depth: number, text: string, tail?: string) => (
    <span className="flex items-center gap-1" style={{ paddingLeft: depth * 14 }}>
      {depth > 0 && <span className="text-ink/30">└</span>}
      <span>{text}</span>
      {tail && <span className="ml-auto">{tail}</span>}
    </span>
  );
  return (
    <span className="block space-y-0.5 rounded-md border border-ink/10 bg-white p-2">
      {row(0, "🏠 Apt A")}
      {row(1, "Lease ends in May")}
      {row(2, "70%: I find a summer sublet", "😊")}
      {row(2, "30%: I pay rent all summer", "😣")}
      {row(1, "Close to campus → sleep in more", "😊")}
    </span>
  );
}

const EXAMPLES: Partial<Record<Tool, () => React.ReactNode>> = {
  proscons: ProsConsExample,
  weighted: WeightedExample,
  matrix: MatrixExample,
  tree: TreeExample,
};

export function ToolExample({ tool }: { tool: Tool }) {
  const Ex = EXAMPLES[tool];
  if (!Ex) return null;
  return (
    <span className="block text-[11px] leading-snug text-ink/80">
      <span className="mb-1 block font-semibold uppercase tracking-wide text-ink/40">Example: Apartment A or B?</span>
      <Ex />
    </span>
  );
}
