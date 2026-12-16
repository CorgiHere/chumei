import {
  cookieHeader,
  hmacHex,
  namedCookieHeader,
  readNamedCookie,
  timingSafeEqual,
} from "../_admin-auth";
import { corsOrigin, type PunchEnv } from "./_shared";
import { sendAdminOtp } from "./notify-top10";

/** Each admin area keeps its own cookies, codes, sessions and rate limits. */
export type AdminScope = {
  otpCookie: string;
  sessionCookie: string;
  cookiePath: string;
  otpKey: string;
  sessionKey: string;
  ratePrefix: string;
  mailLabel: string;
};

const PUNCH_SCOPE: AdminScope = {
  otpCookie: "chumei-punch-otp",
  sessionCookie: "chumei-punch-sess",
  cookiePath: "/api/punchboard/admin/",
  otpKey: "punchboard-admin-otp-v1",
  sessionKey: "punchboard-admin-session-v1",
  ratePrefix: "punchboard-admin-rl-v1",
  mailLabel: "拳擊機後台",
};

export const MANAGE_SCOPE: AdminScope = {
  otpCookie: "chumei-manage-otp",
  sessionCookie: "chumei-manage-sess",
  cookiePath: "/api/site-flags/admin/",
  otpKey: "site-flags-admin-otp-v1",
  sessionKey: "site-flags-admin-session-v1",
  ratePrefix: "site-flags-admin-rl-v1",
  mailLabel: "網站管理",
};

const OTP_TTL_SEC = 10 * 60;
const SESSION_TTL_SEC = 24 * 60 * 60;
const RATE_TTL_SEC = 15 * 60;
const MAX_OTP_SENDS = 5;
const MAX_OTP_TRIES = 5;

type OtpRecord = {
  id: string;
  hash: string;
  tries: number;
  exp: number;
};

type SessionRecord = {
  hash: string;
  exp: number;
};

function clientIp(request: Request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function originAllowed(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin) return request.method === "GET" || request.method === "OPTIONS";
  return corsOrigin(request) === origin;
}

function scopeCookie(
  request: Request,
  scope: AdminScope,
  name: string,
  value: string,
  maxAge: number,
) {
  return namedCookieHeader(request, name, value, maxAge, scope.cookiePath, "Strict");
}

function clearAuthCookies(request: Request, scope: AdminScope) {
  return [
    scopeCookie(request, scope, scope.otpCookie, "", 0),
    scopeCookie(request, scope, scope.sessionCookie, "", 0),
    cookieHeader(request, "", 0),
  ];
}

async function readJson<T>(env: PunchEnv, key: string): Promise<T | null> {
  if (!env.CHUMEI_VOTES) return null;
  try {
    const raw = await env.CHUMEI_VOTES.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function bumpRate(
  env: PunchEnv,
  scope: AdminScope,
  kind: string,
  ip: string,
  max: number,
) {
  if (!env.CHUMEI_VOTES) return { ok: false as const, error: "kv_missing" };
  const key = `${scope.ratePrefix}:${kind}:${ip}`;
  const n = Number.parseInt((await env.CHUMEI_VOTES.get(key)) ?? "0", 10) || 0;
  if (n >= max) return { ok: false as const, error: "rate_limited" };
  await env.CHUMEI_VOTES.put(key, String(n + 1), { expirationTtl: RATE_TTL_SEC });
  return { ok: true as const };
}

function sixDigitCode() {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0] % 1_000_000).padStart(6, "0");
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function passwordOk(password: string, secret: string) {
  return password.length === secret.length && timingSafeEqual(password, secret);
}

export async function isPunchAuthed(
  request: Request,
  env: PunchEnv,
  secret: string,
  scope: AdminScope = PUNCH_SCOPE,
) {
  if (!secret || !env.CHUMEI_VOTES) return false;
  const token = readNamedCookie(request, scope.sessionCookie);
  if (!token || token.length < 32) return false;
  const row = await readJson<SessionRecord>(env, scope.sessionKey);
  if (!row || row.exp < Date.now()) return false;
  const hash = await hmacHex(secret, `sess:${token}`);
  return timingSafeEqual(hash, row.hash);
}

function challengeCookies(request: Request, scope: AdminScope, id: string) {
  return [scopeCookie(request, scope, scope.otpCookie, id, OTP_TTL_SEC)];
}

export async function touchPunchSession(
  request: Request,
  env: PunchEnv,
  secret: string,
  scope: AdminScope = PUNCH_SCOPE,
) {
  if (!secret || !env.CHUMEI_VOTES) return null;
  const token = readNamedCookie(request, scope.sessionCookie);
  if (!token || token.length < 32) return null;
  const row = await readJson<SessionRecord>(env, scope.sessionKey);
  if (!row || row.exp < Date.now()) return null;
  const hash = await hmacHex(secret, `sess:${token}`);
  if (!timingSafeEqual(hash, row.hash)) return null;
  const session: SessionRecord = {
    hash: row.hash,
    exp: Date.now() + SESSION_TTL_SEC * 1000,
  };
  await env.CHUMEI_VOTES.put(scope.sessionKey, JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SEC,
  });
  return scopeCookie(request, scope, scope.sessionCookie, token, SESSION_TTL_SEC);
}

export async function startOtpChallenge(
  request: Request,
  env: PunchEnv,
  secret: string,
  password: string,
  scope: AdminScope = PUNCH_SCOPE,
) {
  if (!env.CHUMEI_VOTES) return { ok: false as const, error: "kv_missing", status: 503 as const };
  if (!env.RESEND_API_KEY && !env.PUNCHBOARD_MAIL_WEBHOOK) {
    return { ok: false as const, error: "mail_unconfigured", status: 503 as const };
  }
  const ip = clientIp(request);
  const sendLimit = await bumpRate(env, scope, "otp", ip, MAX_OTP_SENDS);
  if (!sendLimit.ok) return { ok: false as const, error: sendLimit.error, status: 429 as const };

  const id = randomToken();
  // A wrong password gets the same reply but must not replace a code already mailed to an admin.
  if (passwordOk(password, secret)) {
    const code = sixDigitCode();
    const record: OtpRecord = {
      id,
      hash: await hmacHex(secret, `otp:${id}:${code}`),
      tries: 0,
      exp: Date.now() + OTP_TTL_SEC * 1000,
    };
    await env.CHUMEI_VOTES.put(scope.otpKey, JSON.stringify(record), {
      expirationTtl: OTP_TTL_SEC,
    });
    const mailed = await sendAdminOtp(env, code, scope.mailLabel);
    if (mailed.mailed !== "sent") {
      await env.CHUMEI_VOTES.put(scope.otpKey, "", { expirationTtl: 60 });
    }
  }

  return {
    ok: true as const,
    cookies: challengeCookies(request, scope, id),
  };
}

export async function completeOtpLogin(
  request: Request,
  env: PunchEnv,
  secret: string,
  password: string,
  rawCode: string,
  scope: AdminScope = PUNCH_SCOPE,
) {
  if (!env.CHUMEI_VOTES) return { ok: false as const, error: "kv_missing", status: 503 as const };
  const ip = clientIp(request);
  const accepted = passwordOk(password, secret);
  const code = String(rawCode ?? "").replace(/\D/g, "").slice(0, 6);
  const challengeId = readNamedCookie(request, scope.otpCookie);
  const record = await readJson<OtpRecord>(env, scope.otpKey);
  const dummy = await hmacHex(secret, "otp:missing:000000");
  const expected = record?.hash ?? dummy;
  const provided = await hmacHex(secret, `otp:${challengeId || "missing"}:${code.padStart(6, "0")}`);
  const fresh = Boolean(record && record.id === challengeId && record.exp >= Date.now());
  const match = timingSafeEqual(provided, expected);

  if (!accepted || !fresh || !match || code.length !== 6) {
    if (record && record.id === challengeId) {
      record.tries += 1;
      if (record.tries >= MAX_OTP_TRIES) {
        await env.CHUMEI_VOTES.put(scope.otpKey, "", { expirationTtl: 60 });
      } else {
        await env.CHUMEI_VOTES.put(scope.otpKey, JSON.stringify(record), {
          expirationTtl: OTP_TTL_SEC,
        });
      }
    }
    await bumpRate(env, scope, "otptry", ip, MAX_OTP_TRIES * 3);
    return { ok: false as const, error: "bad_login", status: 401 as const };
  }

  await env.CHUMEI_VOTES.put(scope.otpKey, "", { expirationTtl: 60 });
  const token = randomToken();
  const session: SessionRecord = {
    hash: await hmacHex(secret, `sess:${token}`),
    exp: Date.now() + SESSION_TTL_SEC * 1000,
  };
  await env.CHUMEI_VOTES.put(scope.sessionKey, JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SEC,
  });
  return {
    ok: true as const,
    cookies: [
      scopeCookie(request, scope, scope.otpCookie, "", 0),
      scopeCookie(request, scope, scope.sessionCookie, token, SESSION_TTL_SEC),
      cookieHeader(request, "", 0),
    ],
  };
}

export async function destroySession(
  request: Request,
  env: PunchEnv,
  scope: AdminScope = PUNCH_SCOPE,
) {
  // Only the signed-in admin may end the stored session; others just lose their own cookies.
  if (!(await isPunchAuthed(request, env, env.PUNCHBOARD_ADMIN_SECRET ?? "", scope))) {
    return { ok: true as const, cookies: clearAuthCookies(request, scope) };
  }
  if (env.CHUMEI_VOTES?.delete) {
    await env.CHUMEI_VOTES.delete(scope.sessionKey);
    await env.CHUMEI_VOTES.delete(scope.otpKey);
  } else if (env.CHUMEI_VOTES) {
    await env.CHUMEI_VOTES.put(scope.sessionKey, "", { expirationTtl: 60 });
    await env.CHUMEI_VOTES.put(scope.otpKey, "", { expirationTtl: 60 });
  }
  return { ok: true as const, cookies: clearAuthCookies(request, scope) };
}
