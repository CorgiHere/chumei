import type { PathChoice as Choice } from "../../../src/lib/path-vote";
import { accountIdFor, accountIdFromSession, startSession } from "../_google-auth";
import { corsOrigin } from "../punchboard/_shared";

type Counts = Record<Choice, number>;

/** `dirty` means votes arrived since the last full recount, so the totals may be slightly off. */
type Tally = Counts & { countedAt: number; votedAt: number; dirty: boolean };

/** `day` and `writes` limit how often one account can write; the free database allows few writes a day. */
type VoterMeta = { choice: Choice | typeof REPLACED; day?: string; writes?: number };

type ListedKey = { name: string; metadata?: { choice?: string } | null };

type Env = {
  CHUMEI_VOTES?: {
    get(key: string): Promise<string | null>;
    get(keys: string[]): Promise<Map<string, string | null>>;
    getWithMetadata(
      key: string,
    ): Promise<{ value: string | null; metadata: Partial<VoterMeta> | null }>;
    put(
      key: string,
      value: string,
      options?: { metadata?: VoterMeta; expirationTtl?: number },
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
  waitUntil: (work: Promise<unknown>) => void;
};

const TALLY_KEY = "counts-v4";
/** One record per Google account, keyed by a hash so no account id, name or email is stored. */
const ACCOUNT_PREFIX = "voter-g1:";
/** Votes cast per browser before Google sign-in. Counted until that browser votes with an account. */
const LEGACY_PREFIX = "voter-v3:";
const REPLACED = "replaced";
const ACTIVITY = "path-vote";
const DAILY_WRITE_LIMIT = 10;

/** The most keys the database returns in one read. */
const BULK_READ = 100;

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
      const unread: string[] = [];
      for (const { name, metadata } of page.keys) {
        if (isChoice(metadata?.choice)) counts[metadata.choice] += 1;
        else if (!metadata) unread.push(name);
      }
      // Records written before metadata existed need a read of their value.
      for (let i = 0; i < unread.length; i += BULK_READ) {
        const values = await store.get(unread.slice(i, i + BULK_READ));
        for (const value of values.values()) if (isChoice(value)) counts[value] += 1;
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }
  return counts;
}

function needsRecount(tally: Tally, now: number) {
  const age = now - tally.countedAt;
  return age > RECOUNT_MAX_AGE_MS || (tally.dirty && age > RECOUNT_GAP_MS);
}

async function recount(store: Store): Promise<Tally> {
  const startedAt = Date.now();
  const counts = await countVoters(store);
  // A vote may have arrived while counting, and listings lag by up to a minute: check again later.
  const votedAt = (await readTally(store))?.votedAt ?? 0;
  const tally: Tally = {
    ...counts,
    countedAt: startedAt,
    votedAt,
    dirty: startedAt - votedAt < SETTLE_MS,
  };
  await store.put(TALLY_KEY, JSON.stringify(tally));
  await purgePublicCache();
  return tally;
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
    const stored = await readTally(store);
    // Nobody waits for a recount: show the stored totals now and correct them in the background.
    if (stored && needsRecount(stored, Date.now())) {
      context.waitUntil(recount(store).catch(() => undefined));
    }
    const body = { ...publicCounts(stored ?? (await recount(store))), ready: true };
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

  let payload: {
    choice?: unknown;
    credential?: unknown;
    session?: unknown;
    voter?: unknown;
  } | null = {};
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return json(request, { error: "invalid_json" }, 400);
  }

  const choice = payload?.choice;
  const credential = typeof payload?.credential === "string" ? payload.credential : "";
  const session = typeof payload?.session === "string" ? payload.session : "";
  const legacyId = typeof payload?.voter === "string" ? payload.voter.slice(0, 80) : "";
  if (!isChoice(choice)) return json(request, { error: "invalid_choice" }, 400);
  if (!credential && !session) return json(request, { error: "login_required" }, 401);

  try {
    const account = credential
      ? await accountIdFor(ACTIVITY, credential)
      : await accountIdFromSession(store, ACTIVITY, session);
    if (!account) return json(request, { error: "login_invalid" }, 401);

    const key = `${ACCOUNT_PREFIX}${account}`;
    const [tally, record, byBrowser] = await Promise.all([
      readTally(store).then((stored) => stored ?? recount(store)),
      store.getWithMetadata(key),
      legacyId ? store.get(`${LEGACY_PREFIX}${legacyId}`) : null,
    ]);
    const previous = isChoice(record.value) ? record.value : null;
    const replaced = isChoice(byBrowser) ? byBrowser : null;
    if (!credential && previous === choice && !replaced) {
      return json(request, { ...publicCounts(tally), ready: true, you: choice });
    }

    const day = new Date().toISOString().slice(0, 10);
    const writes = record.metadata?.day === day ? (record.metadata.writes ?? 0) : 0;
    if (writes >= DAILY_WRITE_LIMIT) {
      return json(request, { error: "rate_limited", you: previous }, 429);
    }

    // Only what the visitor must be sure of is awaited. If any write fails they retry the whole vote,
    // which is safe: every record is keyed by account or browser, so nothing is counted twice.
    const [newSession] = await Promise.all([
      credential ? startSession(store, ACTIVITY, account) : undefined,
      store.put(key, choice, { metadata: { choice, day, writes: writes + 1 } }),
      replaced
        ? store.put(`${LEGACY_PREFIX}${legacyId}`, REPLACED, { metadata: { choice: REPLACED } })
        : undefined,
    ]);

    let counts: Counts = tally;
    if (previous !== choice || replaced) {
      const next: Tally = { ...tally, votedAt: Date.now(), dirty: true };
      for (const old of [previous, replaced]) {
        if (old) next[old] = Math.max(0, next[old] - 1);
      }
      next[choice] += 1;
      counts = next;
      // A refused write is fine: the voter record is saved, so the next recount includes this vote.
      context.waitUntil(
        store
          .put(TALLY_KEY, JSON.stringify(next))
          .catch(() => undefined)
          .then(purgePublicCache),
      );
    }

    return json(request, {
      ...publicCounts(counts),
      ready: true,
      you: choice,
      session: newSession,
    });
  } catch {
    return json(request, { error: "unavailable" }, 503);
  }
}
