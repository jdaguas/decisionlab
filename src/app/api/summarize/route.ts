import Anthropic from "@anthropic-ai/sdk";
import { DigestSchema } from "@/lib/digestSchema";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";
import { MAX_BODY, summarize } from "@/lib/server/takeaway";

/*
 * POST /api/summarize: the AI takeaway. Prompt and model call live in lib/server/takeaway.ts.
 * Cost guards: per-IP and global rate limits, a capped request body, and a max_tokens cap
 * on every call. Set a spending limit in the Anthropic Console too.
 */

export async function POST(req: Request) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return Response.json({ error: "The AI takeaway isn't set up on this server yet." }, { status: 503 });
  }
  const ip = clientIp(req);
  if (!rateLimit(`ai:${ip}`, 10, 10 * 60 * 1000) || !rateLimit(`ai-day:${ip}`, 50, 24 * 60 * 60 * 1000)) {
    return Response.json({ error: "That's a lot of takeaways! Try again in a few minutes." }, { status: 429 });
  }
  if (!rateLimit("ai-global", 150, 24 * 60 * 60 * 1000)) {
    return Response.json({ error: "The AI takeaway is resting for today. Try again tomorrow." }, { status: 429 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return Response.json({ error: "Too much data to summarize." }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = DigestSchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "That dilemma doesn't look right." }, { status: 400 });
  const digest = parsed.data;

  try {
    const r = await summarize(digest);
    if (!r.ok) {
      return r.reason === "refusal"
        ? Response.json({ error: "Couldn't summarize this one. Try rewording an entry." }, { status: 422 })
        : Response.json({ error: "The AI got tongue-tied. Try again." }, { status: 502 });
    }
    console.log("ai takeaway", r.usage);
    return Response.json(r.takeaway);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "The AI is busy right now. Try again in a minute." }, { status: 429 });
    }
    if (e instanceof Anthropic.APIError) {
      console.error("ai takeaway API error", e.status, e.message);
    } else {
      console.error("ai takeaway failed", e);
    }
    return Response.json({ error: "Couldn't reach the AI. Try again." }, { status: 502 });
  }
}
