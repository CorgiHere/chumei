import { GOOGLE_CLIENT_ID } from "../../src/lib/google-auth";
import type { Database } from "./_database";

const CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const CERTS_TTL_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SEC = 60;

type GoogleKey = JsonWebKey & { kid?: string };

let certs: { keys: GoogleKey[]; at: number } | null = null;

async function findKey(kid: string): Promise<GoogleKey | undefined> {
  const hit = certs?.keys.find((key) => key.kid === kid);
  if (hit && certs && Date.now() - certs.at < CERTS_TTL_MS) return hit;
  const res = await fetch(CERTS_URL);
  // Throwing here reports an outage instead of telling a real user their sign-in is bad.
  if (!res.ok) throw new Error("google_certs_unavailable");
  const data = (await res.json()) as { keys?: GoogleKey[] };
  certs = { keys: data.keys ?? [], at: Date.now() };
  return certs.keys.find((key) => key.kid === kid);
}

function bytes(part: string) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function parse(part: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes(part)));
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Returns Google's stable account id for a valid ID token issued to this site, otherwise null. */
async function verifyGoogleIdToken(
  token: string,
  clientId: string,
): Promise<string | null> {
  const parts = token.split(".");
  if (!clientId || token.length > 4096 || parts.length !== 3) return null;
  const header = parse(parts[0]);
  const claims = parse(parts[1]);
  if (!claims || header?.alg !== "RS256" || typeof header.kid !== "string") return null;

  const now = Date.now() / 1000;
  const issuerOk =
    claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (!issuerOk || claims.aud !== clientId) return null;
  if (typeof claims.exp !== "number" || claims.exp + CLOCK_SKEW_SEC < now) return null;
  if (typeof claims.sub !== "string" || !claims.sub) return null;

  const jwk = await findKey(header.kid);
  if (!jwk) return null;
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
  let signature: Uint8Array<ArrayBuffer>;
  try {
    signature = bytes(parts[2]);
  } catch {
    return null;
  }
  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  return (await crypto.subtle.verify(algorithm.name, key, signature, signed))
    ? claims.sub
    : null;
}

/**
 * Anonymous id for the signed-in person, or null when the sign-in is not valid.
 * Each activity gets a different id for the same person, so records cannot be linked across activities.
 * The activity name is part of every stored id: never rename one that already has records.
 */
export async function accountIdFor(activity: string, credential: string): Promise<string | null> {
  const sub = await verifyGoogleIdToken(credential, GOOGLE_CLIENT_ID);
  if (!sub) return null;
  return sha256Hex(`chumei-${activity}:${sub}`);
}

async function sha256Hex(text: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}

function hex(data: Uint8Array) {
  return [...data].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const SESSION_TTL_MS = 180 * 24 * 60 * 60 * 1000;

/** Only the token's hash is stored, so reading the database does not let anyone act as a visitor. */
async function sessionKey(activity: string, token: string) {
  return `session-v1:${activity}:${await sha256Hex(token)}`;
}

/**
 * A new sign-in to save in `sessions`. The token goes to the browser, which can then act for the
 * account again, in this activity only, without another sign-in.
 */
export async function newSession(activity: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  return { token, key: await sessionKey(activity, token), expiresAt: Date.now() + SESSION_TTL_MS };
}

export async function accountIdFromSession(db: Database, activity: string, token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const row = await db
    .prepare("SELECT account FROM sessions WHERE token_key = ? AND expires_at > ?")
    .bind(await sessionKey(activity, token), Date.now())
    .first<{ account: string }>();
  return row?.account ?? null;
}
