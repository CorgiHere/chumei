import type { PathChoice as Choice } from "../../../src/lib/path-vote";
import type { Database } from "../_database";
import { accountIdFor, accountIdFromSession, newSession } from "../_google-auth";
import { corsOrigin } from "../punchboard/_shared";

type TotalRow = { choice: Choice; votes: number };

type PagesContext = {
  request: Request;
  env: { CHUMEI_DB?: Database };
  waitUntil: (work: Promise<unknown>) => void;
};

/** One row per Google account, keyed by a hash so no account id, name or email is stored. */
const ACCOUNT_PREFIX = "voter-g1:";
/** Votes cast per browser before Google sign-in. Counted until that browser votes with an account. */
const LEGACY_PREFIX = "voter-v3:";
const ACTIVITY = "path-vote";
const DAILY_WRITE_LIMIT = 10;

const PUBLIC_CACHE_KEY = "https://chumei.org/api/path-vote/public-v2";
const PUBLIC_CACHE_SEC = 10;

const TOTALS_SQL = "SELECT choice, votes FROM path_vote_totals";

/** Adds or changes the account's single vote, unless it already wrote too often today. */
const VOTE_SQL = `
  INSERT INTO path_votes (voter, choice, day, writes, written_by) VALUES (?1, ?2, ?3, 1, ?4)
  ON CONFLICT (voter) DO UPDATE SET
    choice = excluded.choice,
    writes = CASE WHEN day = excluded.day THEN writes + 1 ELSE 1 END,
    day = excluded.day,
    written_by = excluded.written_by
  WHERE day <> excluded.day OR writes < ?5`;

/** The next two only take effect when this same request's vote was accepted. */
const REPLACE_LEGACY_SQL = `
  UPDATE path_votes SET choice = 'replaced'
  WHERE voter = ?1 AND EXISTS (SELECT 1 FROM path_votes WHERE voter = ?2 AND written_by = ?3)`;

const SAVE_SESSION_SQL = `
  INSERT INTO sessions (token_key, account, expires_at)
  SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM path_votes WHERE voter = ?4 AND written_by = ?5)`;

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

function toCounts(rows: TotalRow[]) {
  const votes = (choice: Choice) => {
    const row = rows.find((item) => item.choice === choice);
    // Never show a missing total as zero votes.
    if (!row) throw new Error("totals_missing");
    return row.votes;
  };
  return { qingjiao: votes("qingjiao"), jiaoqing: votes("jiaoqing"), ready: true };
}

export async function onRequestOptions(context: PagesContext) {
  return json(context.request, {});
}

export async function onRequestGet(context: PagesContext) {
  const { request, env } = context;
  const unavailable = () => json(request, { qingjiao: 0, jiaoqing: 0, ready: false }, 503);
  if (!env.CHUMEI_DB) return unavailable();

  const cacheKey = new Request(PUBLIC_CACHE_KEY);
  const cached = await caches.default.match(cacheKey).catch(() => undefined);
  if (cached) return json(request, await cached.json());

  try {
    const { results } = await env.CHUMEI_DB.prepare(TOTALS_SQL).all<TotalRow>();
    const body = toCounts(results);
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
    return unavailable();
  }
}

export async function onRequestPost(context: PagesContext) {
  const { request, env } = context;
  const db = env.CHUMEI_DB;
  if (!db) return json(request, { error: "unavailable" }, 503);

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
      : await accountIdFromSession(db, ACTIVITY, session);
    if (!account) return json(request, { error: "login_invalid" }, 401);

    const voter = `${ACCOUNT_PREFIX}${account}`;
    const requestId = crypto.randomUUID();
    const day = new Date().toISOString().slice(0, 10);
    const work = [
      db.prepare(VOTE_SQL).bind(voter, choice, day, requestId, DAILY_WRITE_LIMIT),
      db.prepare("SELECT 1 AS saved FROM path_votes WHERE voter = ? AND written_by = ?").bind(
        voter,
        requestId,
      ),
    ];
    if (legacyId) {
      work.push(
        db.prepare(REPLACE_LEGACY_SQL).bind(`${LEGACY_PREFIX}${legacyId}`, voter, requestId),
      );
    }
    const started = credential ? await newSession(ACTIVITY) : null;
    if (started) {
      work.push(
        db
          .prepare(SAVE_SESSION_SQL)
          .bind(started.key, account, started.expiresAt, voter, requestId),
        db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(Date.now()),
      );
    }
    work.push(db.prepare(TOTALS_SQL));

    // One transaction: the vote, the replaced browser vote and the totals change together or not at all.
    const done = await db.batch<unknown>(work);
    if (done[1].results.length === 0) return json(request, { error: "rate_limited" }, 429);

    context.waitUntil(
      caches.default.delete(new Request(PUBLIC_CACHE_KEY)).catch(() => undefined),
    );
    return json(request, {
      ...toCounts(done[done.length - 1].results as TotalRow[]),
      you: choice,
      session: started?.token,
    });
  } catch {
    return json(request, { error: "unavailable" }, 503);
  }
}
