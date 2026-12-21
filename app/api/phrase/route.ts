import { z } from "zod";
import { loadFixture } from "@/stats-store";
import { findFact, phrase, phraserAvailable } from "@/phraser/phrase";

const Body = z.object({
  fixtureId: z.string().max(64),
  factId: z.string().max(200),
  text: z.string().max(300),
});

/**
 * POST { fixtureId, factId, text } → 200 { text } with a checked AI rewrite,
 * or 204 when there is none (no credentials, unknown fact, or the rewrite failed a check).
 * The card always has its template text, so 204 is a normal answer.
 */
export async function POST(request: Request) {
  if (!phraserAvailable()) return new Response(null, { status: 204, headers: { "x-phraser": "off" } });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Expected { fixtureId, factId, text }." }, { status: 400 });

  const { fixtureId, factId, text } = body.data;
  const fact = findFact(fixtureId, factId, text);
  if (!fact) return new Response(null, { status: 204, headers: { "x-phraser": "unknown-fact" } });

  const out = await phrase(loadFixture(fixtureId).fixture.sport, fact);
  return out ? Response.json({ text: out }) : new Response(null, { status: 204, headers: { "x-phraser": "rejected" } });
}
