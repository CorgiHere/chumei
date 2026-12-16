import {
  isDemoEntry,
  json,
  normalizePhone,
  normalizePlayerId,
  phonesFromContact,
  publicEntry,
  rank,
  readBoard,
  readRoster,
  type PunchEnv,
} from "../_shared";

type PagesContext = {
  request: Request;
  env: PunchEnv;
};

const LOOKUP_LIMIT = 20;
const LOOKUP_WINDOW_SEC = 15 * 60;

/** Counts lookups per IP. A KV failure must not take the lookup down. */
async function overLimit(request: Request, env: PunchEnv) {
  if (!env.CHUMEI_VOTES) return false;
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const key = `punchboard-lookup-rl-v1:${ip}`;
  try {
    const n = Number.parseInt((await env.CHUMEI_VOTES.get(key)) ?? "0", 10) || 0;
    if (n >= LOOKUP_LIMIT) return true;
    await env.CHUMEI_VOTES.put(key, String(n + 1), { expirationTtl: LOOKUP_WINDOW_SEC });
  } catch {
    /* ignore */
  }
  return false;
}

export async function onRequestOptions(context: PagesContext) {
  return json(context.request, {});
}

export async function onRequestGet(context: PagesContext) {
  const phone = normalizePhone(new URL(context.request.url).searchParams.get("phone") ?? "");
  if (phone.length < 9) {
    return json(context.request, { error: "missing_phone" }, 400, {
      "Cache-Control": "no-store",
    });
  }

  if (await overLimit(context.request, context.env)) {
    return json(context.request, { error: "rate_limited" }, 429, {
      "Cache-Control": "no-store",
      "Retry-After": String(LOOKUP_WINDOW_SEC),
    });
  }

  const { board, ready } = await readBoard(context.env);
  if (!ready) {
    return json(context.request, { error: "not_ready" }, 503, {
      "Cache-Control": "no-store",
    });
  }

  const roster = await readRoster(context.env);
  const matches = roster.filter((row) => phonesFromContact(row.contact).includes(phone));
  if (matches.length === 0) {
    return json(context.request, { error: "not_found" }, 404, {
      "Cache-Control": "no-store",
    });
  }

  const live = board.entries.filter((entry) => !isDemoEntry(entry));
  const rankedHits = matches.flatMap((registrant) => {
    const hit = rank(live, registrant.gender).find(
      (row) => normalizePlayerId(row.id) === normalizePlayerId(registrant.id),
    );
    return hit && hit.score >= 1 ? [hit] : [];
  });
  rankedHits.sort((a, b) => b.score - a.score);
  const picked = rankedHits[0];
  if (!picked) {
    return json(context.request, { error: "no_score" }, 404, {
      "Cache-Control": "no-store",
    });
  }

  return json(context.request, { ok: true, ...publicEntry(picked) }, 200, {
    "Cache-Control": "no-store",
  });
}
