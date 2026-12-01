import { z } from "zod";

/*
 * The compact summary of a dilemma that gets sent to the AI takeaway.
 * The browser builds it (see digest.ts); the server re-checks it against this
 * schema, so every string and list has a hard cap no matter who sends it.
 */

const str = (max: number) => z.string().max(max);
const label = str(80);

export const DigestSchema = z.object({
  question: str(200),
  options: z.array(z.object({ label, ruledOutBy: z.array(str(100)).max(6) })).min(2).max(6),
  /** Which option each tool's math favors, computed by the app (null = no data or a tie). */
  leaders: z.object({
    prosCons: label.nullable(),
    weighted: label.nullable(),
    matrix: label.nullable(),
    tree: label.nullable(),
    friends: label.nullable(),
  }),
  prosCons: z
    .array(
      z.object({
        option: label,
        net: z.number().int().min(-500).max(500),
        pros: z.array(z.object({ text: str(120), weight: z.number().int().min(1).max(3) })).max(8),
        cons: z.array(z.object({ text: str(120), weight: z.number().int().min(1).max(3) })).max(8),
      }),
    )
    .max(6),
  weighted: z
    .object({
      criteria: z.array(z.object({ label: str(60), weight: z.number().int().min(1).max(5) })).max(10),
      results: z
        .array(
          z.object({
            option: label,
            percent: z.number().min(0).max(100),
            scores: z.array(z.object({ criterion: str(60), score: z.number().int().min(1).max(5) })).max(10),
          }),
        )
        .max(6),
    })
    .nullable(),
  matrices: z
    .array(z.object({ name: str(80), placements: z.array(z.object({ option: label, quadrant: str(40) })).max(6) }))
    .max(5),
  tree: z.array(z.object({ option: label, feeling: str(20).nullable(), branches: z.array(str(200)).max(12) })).max(6),
  friends: z
    .object({
      totalVotes: z.number().int().min(0).max(100_000),
      tallies: z.array(z.object({ option: label, votes: z.number().int().min(0).max(100_000) })).max(6),
      reasons: z.array(z.object({ option: label.nullable(), reason: str(280) })).max(20),
    })
    .nullable(),
});

export type Digest = z.infer<typeof DigestSchema>;

/** What the model returns. Length limits live in the prompt; the server trims as a backstop. */
export const TakeawaySchema = z.object({
  headline: z.string(),
  why: z.array(z.string()),
  tension: z.string(),
  question: z.string(),
  enoughData: z.boolean(),
});

export type Takeaway = z.infer<typeof TakeawaySchema>;
