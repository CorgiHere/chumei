import {
  MANAGE_SCOPE,
  completeOtpLogin,
  destroySession,
  isPunchAuthed,
  originAllowed,
  startOtpChallenge,
} from "../../punchboard/_admin-session";
import type { PunchEnv } from "../../punchboard/_shared";
import {
  FLAGS_KEY,
  flagsJson,
  publicFlagsPayload,
  purgeFlagsCache,
  readFlags,
} from "../_shared";

type PagesContext = {
  request: Request;
  env: PunchEnv;
};

function authedJson(request: Request, body: unknown, status = 200) {
  return flagsJson(request, body, status, {
    "Access-Control-Allow-Credentials": "true",
    "Cache-Control": "no-store",
  });
}

function withCookies(request: Request, body: unknown, cookies: string[]) {
  const res = authedJson(request, body);
  const headers = new Headers(res.headers);
  for (const line of cookies) headers.append("Set-Cookie", line);
  return new Response(res.body, { status: 200, headers });
}

export async function onRequestOptions(context: PagesContext) {
  return authedJson(context.request, {});
}

export async function onRequestGet(context: PagesContext) {
  const secret = context.env.PUNCHBOARD_ADMIN_SECRET ?? "";
  if (!secret) {
    return authedJson(context.request, { error: "admin_unconfigured", ready: false }, 503);
  }
  if (!(await isPunchAuthed(context.request, context.env, secret, MANAGE_SCOPE))) {
    return authedJson(context.request, { error: "unauthorized", ok: false }, 401);
  }
  const { flags, ready } = await readFlags(context.env);
  return authedJson(context.request, { ok: true, ...publicFlagsPayload(flags, ready) });
}

export async function onRequestPost(context: PagesContext) {
  const { request, env } = context;
  const secret = env.PUNCHBOARD_ADMIN_SECRET ?? "";
  if (!secret) {
    return authedJson(request, { error: "admin_unconfigured", ready: false }, 503);
  }

  let payload: {
    action?: string;
    password?: string;
    code?: string;
    joinFab?: boolean;
    joinTape?: boolean;
    joinSpin?: boolean;
    joinFooter?: boolean;
    joinAbout?: boolean;
  } = {};
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return authedJson(request, { error: "invalid_json" }, 400);
  }

  const action = payload.action;
  if (!originAllowed(request)) {
    return authedJson(request, { error: "forbidden" }, 403);
  }
  if (action === "challenge") {
    const started = await startOtpChallenge(
      request,
      env,
      secret,
      String(payload.password ?? ""),
      MANAGE_SCOPE,
    );
    if (!started.ok) return authedJson(request, { error: started.error }, started.status);
    return withCookies(request, { ok: true, sent: true }, started.cookies);
  }
  if (action === "login") {
    const finished = await completeOtpLogin(
      request,
      env,
      secret,
      String(payload.password ?? ""),
      String(payload.code ?? ""),
      MANAGE_SCOPE,
    );
    if (!finished.ok) return authedJson(request, { error: finished.error }, finished.status);
    return withCookies(request, { ok: true }, finished.cookies);
  }
  if (action === "logout") {
    const done = await destroySession(request, env, MANAGE_SCOPE);
    return withCookies(request, { ok: true }, done.cookies);
  }

  if (!(await isPunchAuthed(request, env, secret, MANAGE_SCOPE))) {
    return authedJson(request, { error: "unauthorized" }, 401);
  }
  if (!env.CHUMEI_VOTES) {
    return authedJson(request, { error: "kv_missing", ready: false }, 503);
  }
  if (action !== "save") {
    return authedJson(request, { error: "unknown_action" }, 400);
  }

  const current = await readFlags(env);
  const flags = {
    joinFab: payload.joinFab === undefined ? current.flags.joinFab : payload.joinFab !== false,
    joinTape: payload.joinTape === undefined ? current.flags.joinTape : payload.joinTape !== false,
    joinSpin: payload.joinSpin === undefined ? current.flags.joinSpin : payload.joinSpin !== false,
    joinFooter:
      payload.joinFooter === undefined ? current.flags.joinFooter : payload.joinFooter !== false,
    joinAbout:
      payload.joinAbout === undefined ? current.flags.joinAbout : payload.joinAbout !== false,
    updatedAt: new Date().toISOString(),
  };
  await env.CHUMEI_VOTES.put(FLAGS_KEY, JSON.stringify(flags));
  await purgeFlagsCache();
  return authedJson(request, { ok: true, ready: true, ...flags });
}
