import type { PathChoice as Choice } from "../../../src/lib/path-vote";
import { accountIdFor } from "../_google-auth";
import { corsOrigin } from "../punchboard/_shared";

type Counts = Record<Choice, number>;

/** `dirty` means votes arrived since the last full recount, so the totals may be slightly off. */
type Tally = Counts & { countedAt: number; votedAt: number; dirty: boolean };

type ListedKey = { name: string; metadata?: { choice?: string } | null };

type Env = {
  CHUMEI_VOTES?: {
    get(key: string): Promise<string | null>;
    put(
      key: string,
      value: string,
      options?: { metadata?: { choice: Choice } },
    ): Promise<void>;
    list(options: { prefix: string; cursor?: string }): Promise<{
      keys: ListedKey[];
      list_complete: boolean;
      cursor?: string;
    }>;
  };
};

type Store = NonNullable<Env["CHUMEI_VOTES"]>;

type PagesContext = {
  request: Request;
  env: Env;
};

const TALLY_KEY = "counts-v4";
/** One record per Google account, keyed by a hash so no account id, name or email is stored. */
const ACCOUNT_PREFIX = "voter-g1:";
/** Votes cast per browser before Google sign-in. Still counted, never written again. */
const LEGACY_PREFIX = "voter-v3:";

const RECOUNT_GAP_MS = 2 * 60 * 1000;
const SETTLE_MS = 60 * 1000;
const RECOUNT_MAX_AGE_MS = 6 * 60 * 60 * 1000;

const PUBLIC_CACHE_KEY = "https://chumei.org/api/path-vote/public-v1";
const PUBLIC_CACHE_SEC = 10;

function isChoice(value: unknown): value is Choice {
  return value === "qingjiao" || value === "jiaoqing";
}

function json(request: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": corsOrigin(request),
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      Vary: "Origin",
    },
  });
}

function publicCounts(tally: Counts) {
  return { qingjiao: tally.qingjiao, jiaoqing: tally.jiaoqing };
}

async function readTally(store: Store): Promise<Tally | null> {
  try {
    const raw = await store.get(TALLY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Tally>;
    return {
      qingjiao: Number(parsed.qingjiao) || 0,
      jiaoqing: Number(parsed.jiaoqing) || 0,
      countedAt: Number(parsed.countedAt) || 0,
      votedAt: Number(parsed.votedAt) || 0,
      dirty: parsed.dirty !== false,
    };
  } catch {
    return null;
  }
}

/** Each voter's own record is the source of truth; the stored total is only a shortcut. */
async function countVoters(store: Store): Promise<Counts> {
  const counts: Counts = { qingjiao: 0, jiaoqing: 0 };
  for (const prefix of [LEGACY_PREFIX, ACCOUNT_PREFIX]) {
    let cursor: string | undefined;
    do {
      const page = await store.list({ prefix, cursor });
      const choices = await Promise.all(
        // Records written before metadata existed need a read of their value.
        page.keys.map((key) => key.metadata?.choice ?? store.get(key.name)),
      );
      for (const choice of choices) if (isChoice(choice)) counts[choice] += 1;
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }
  return counts;
}

function needsRecount(tally: Tally | null, now: number) {
  if (!tally) return true;
  const age = now - tally.countedAt;
  return age > RECOUNT_MAX_AGE_MS || (tally.dirty && age > RECOUNT_GAP_MS);
}

async function currentTally(store: Store): Promise<Tally> {
  const now = Date.now();
  const tally = await readTally(store);
  if (tally && !needsRecount(tally, now)) return tally;
  try {
    const votedAt = tally?.votedAt ?? 0;
    const next: Tally = {
      ...(await countVoters(store)),
      countedAt: now,
      votedAt,
      // KV listings lag by up to a minute, so a very recent vote needs one more pass.
      dirty: now - votedAt < SETTLE_MS,
    };
    await store.put(TALLY_KEY, JSON.stringify(next));
    return next;
  } catch (error) {
    if (tally) return tally;
    throw error;
  }
}

async function purgePublicCache() {
  try {
    await caches.default.delete(new Request(PUBLIC_CACHE_KEY));
  } catch {
    /* ignore */
  }
}

export async function onRequestOptions(context: PagesContext) {
  return json(context.request, {});
}

export async function onRequestGet(context: PagesContext) {
  const { request, env } = context;
  const store = env.CHUMEI_VOTES;
  if (!store) return json(request, { qingjiao: 0, jiaoqing: 0, ready: false });

  const cacheKey = new Request(PUBLIC_CACHE_KEY);
  const cached = await caches.default.match(cacheKey).catch(() => undefined);
  if (cached) return json(request, await cached.json());

  try {
    const body = { ...publicCounts(await currentTally(store)), ready: true };
    await caches.default
      .put(
        cacheKey,
        new Response(JSON.stringify(body), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${PUBLIC_CACHE_SEC}`,
          },
        }),
      )
      .catch(() => undefined);
    return json(request, body);
  } catch {
    return json(request, { qingjiao: 0, jiaoqing: 0, ready: false }, 503);
  }
}

export async function onRequestPost(context: PagesContext) {
  const { request, env } = context;
  const store = env.CHUMEI_VOTES;
  if (!store) return json(request, { ready: false }, 503);

  let payload: { choice?: unknown; credential?: unknown; voter?: unknown } | null = {};
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return json(request, { error: "invalid_json" }, 400);
  }

  const choice = payload?.choice;
  const credential = payload?.credential;
  const legacyId = typeof payload?.voter === "string" ? payload.voter.slice(0, 80) : "";
  if (!isChoice(choice)) return json(request, { error: "invalid_choice" }, 400);
  if (typeof credential !== "string" || !credential) {
    return json(request, { error: "login_required" }, 401);
  }

  try {
    const account = await accountIdFor("path-vote", credential);
    if (!account) return json(request, { error: "login_invalid" }, 401);

    const key = `${ACCOUNT_PREFIX}${account}`;
    const [tally, byAccount, byBrowser] = await Promise.all([
      currentTally(store),
      store.get(key),
      legacyId ? store.get(`${LEGACY_PREFIX}${legacyId}`) : null,
    ]);
    const previous = [byAccount, byBrowser].find(isChoice);
    if (previous) {
      return json(request, {
        ...publicCounts(tally),
        ready: true,
        you: previous,
        alreadyVoted: true,
      });
    }

    // The voter record goes first: once it is saved, a recount can always recover the vote.
    await store.put(key, choice, { metadata: { choice } });

    const latest = (await readTally(store)) ?? tally;
    const next: Tally = { ...latest, votedAt: Date.now(), dirty: true };
    next[choice] += 1;
    try {
      await store.put(TALLY_KEY, JSON.stringify(next));
    } catch {
      /* Simultaneous writes can be refused; the next recount includes this vote. */
    }
    await purgePublicCache();
    return json(request, { ...publicCounts(next), ready: true, you: choice });
  } catch {
    return json(request, { error: "unavailable" }, 503);
  }
}
