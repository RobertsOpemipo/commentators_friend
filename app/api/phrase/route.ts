import { z } from "zod";
import { loadFixture } from "@/stats-store";
import { attempt, findFact, gatewayAuth, MODEL, phrase, phraserAvailable } from "@/phraser/phrase";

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

/** The fact ?probe=1 sends: a curated note, so it is always known and costs one call per instance. */
const PROBE = {
  id: "note:cle-52-years",
  text: "Cleveland's first major sports title since 1964 ends a 52-year wait.",
};

/**
 * GET → whether the phraser can run here, and how it would authenticate. No secrets.
 * GET ?probe=1 also sends one fixed fact through the model and reports what came back.
 */
export async function GET(request: Request) {
  const status = {
    available: phraserAvailable(request.headers),
    auth: gatewayAuth(request.headers),
    model: MODEL,
    switchedOff: process.env.PHRASER === "off",
  };
  if (!status.available || new URL(request.url).searchParams.get("probe") !== "1") return Response.json(status);
  const probe = await attempt("basketball", PROBE);
  console.info(`phraser: probe ${probe.outcome}`);
  return Response.json({ ...status, probe: { fact: PROBE.text, ...probe } });
}
