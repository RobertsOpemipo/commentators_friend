import { z } from "zod";
import { loadFixture } from "@/stats-store";
import { findFact, gatewayAuth, MODEL, phrase, phraserAvailable } from "@/phraser/phrase";

const Body = z.object({
  fixtureId: z.string().max(64),
  factId: z.string().max(200),
  text: z.string().max(300),
});

/** One log line per outcome, so a deployment shows whether the phraser runs. Never logs secrets. */
function answer(outcome: "off" | "unknown-fact" | "rejected" | "ok", factId?: string, text?: string) {
  console.info(`phraser: ${outcome}${factId ? ` ${factId}` : ""}`);
  if (outcome === "ok" && text) return Response.json({ text });
  return new Response(null, { status: 204, headers: { "x-phraser": outcome } });
}

/**
 * POST { fixtureId, factId, text } → 200 { text } with a checked AI rewrite,
 * or 204 when there is none (no credentials, unknown fact, or the rewrite failed a check).
 * The card always has its template text, so 204 is a normal answer.
 */
export async function POST(request: Request) {
  if (!phraserAvailable(request.headers)) return answer("off");

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Expected { fixtureId, factId, text }." }, { status: 400 });

  const { fixtureId, factId, text } = body.data;
  const fact = findFact(fixtureId, factId, text);
  if (!fact) return answer("unknown-fact", factId);

  const out = await phrase(loadFixture(fixtureId).fixture.sport, fact);
  return out ? answer("ok", factId, out) : answer("rejected", factId);
}

/** GET → whether the phraser can run here, and how it would authenticate. No secrets. */
export function GET(request: Request) {
  return Response.json({
    available: phraserAvailable(request.headers),
    auth: gatewayAuth(request.headers),
    model: MODEL,
    switchedOff: process.env.PHRASER === "off",
  });
}
