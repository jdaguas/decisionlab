import type { Dilemma, PollResults, TreeNode } from "./types";
import type { Digest } from "./digestSchema";
import {
  brokenBy, feelingFor, labelOf, matrixLeader, matrixName, prosConsLeader, prosConsSummary,
  quadrantOf, scoreFor, treeLeader, weightedLeader, weightedSummary,
} from "./analysis";
import { scoreOfBranches } from "./tree";
import { juryLeader } from "./usePoll";

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/** Branches as readable lines, e.g. "Lease ends in May → 70%: I find a sublet (Good)". */
function treeLines(nodes: TreeNode[], prefix = "", out: string[] = [], depth = 0): string[] {
  for (const n of nodes) {
    if (out.length >= 12 || depth > 3 || !n.text.trim()) continue;
    const chance = n.chance != null ? `${n.chance}%: ` : "";
    const feel = n.value != null ? ` (${feelingFor(n.value).label})` : "";
    const line = `${prefix}${chance}${n.text.trim()}${feel}`;
    out.push(cut(line, 200));
    treeLines(n.children, `${prefix}${n.text.trim()} → `, out, depth + 1);
  }
  return out;
}

/** Everything the AI needs, small and pre-computed. The app does the math; the AI only explains it. */
export function buildDigest(d: Dilemma, poll: PollResults | null): Digest {
  const L = (id: string | null) => (id ? cut(labelOf(d.options, id), 80) : null);
  const opt = (id: string) => cut(labelOf(d.options, id), 80);
  const summary = prosConsSummary(d);
  const crit = d.criteria.filter((c) => c.label.trim()).slice(0, 10);
  const factorsFor = (optionId: string, type: "pro" | "con") =>
    d.factors
      .filter((f) => f.optionId === optionId && f.type === type && f.text.trim())
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 8)
      .map((f) => ({ text: cut(f.text.trim(), 120), weight: f.weight }));

  return {
    question: cut(d.question, 200),
    options: d.options.slice(0, 6).map((o) => ({ label: cut(o.label, 80), ruledOutBy: brokenBy(d, o.id).map((t) => cut(t, 100)).slice(0, 6) })),
    leaders: {
      prosCons: L(prosConsLeader(d)),
      weighted: L(weightedLeader(d)),
      matrix: L(matrixLeader(d)),
      tree: L(treeLeader(d)),
      friends: L(juryLeader(poll)),
    },
    prosCons: d.options
      .slice(0, 6)
      .map((o) => ({ option: opt(o.id), net: summary.find((s) => s.optionId === o.id)?.net ?? 0, pros: factorsFor(o.id, "pro"), cons: factorsFor(o.id, "con") }))
      .filter((r) => r.pros.length || r.cons.length),
    weighted: crit.length
      ? {
          criteria: crit.map((c) => ({ label: cut(c.label.trim(), 60), weight: c.weight })),
          results: weightedSummary(d).slice(0, 6).map((r) => ({
            option: opt(r.optionId),
            percent: r.percent,
            scores: crit.map((c) => ({ criterion: cut(c.label.trim(), 60), score: scoreFor(d, r.optionId, c.id) })),
          })),
        }
      : null,
    matrices: d.matrices
      .filter((m) => Object.keys(m.pos).length)
      .slice(0, 5)
      .map((m) => ({
        name: cut(matrixName(m), 80),
        placements: d.options.filter((o) => m.pos[o.id]).slice(0, 6).map((o) => ({ option: opt(o.id), quadrant: cut(quadrantOf(m, m.pos[o.id]), 40) })),
      })),
    tree: d.options
      .slice(0, 6)
      .map((o) => {
        const list = d.tree[o.id] ?? [];
        const score = scoreOfBranches(list);
        return { option: opt(o.id), feeling: score != null ? feelingFor(score).label : null, branches: treeLines(list) };
      })
      .filter((t) => t.branches.length),
    friends:
      poll && poll.totalVotes > 0
        ? {
            totalVotes: poll.totalVotes,
            tallies: poll.options.slice(0, 6).map((o) => ({ option: cut(o.label, 80), votes: poll.tallies[o.id] ?? 0 })),
            reasons: poll.reasons
              .filter((r) => r.reason.trim())
              .slice(0, 20)
              .map((r) => ({ option: r.optionId ? cut(labelOf(poll.options, r.optionId), 80) : null, reason: cut(r.reason.trim(), 280) })),
          }
        : null,
  };
}

/** True once at least one tool has something in it worth summarizing. */
export function digestHasData(g: Digest): boolean {
  return g.prosCons.length > 0 || !!g.weighted || g.matrices.length > 0 || g.tree.length > 0 || !!g.friends;
}

/** Short fingerprint, so a saved takeaway can say "you've changed things since". */
export function digestSig(g: Digest): string {
  const s = JSON.stringify(g);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
