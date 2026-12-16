/**
 * OAuth web client id for every sign-in on this site. It is public by design; no client secret is used.
 * Sign-in shows as paused while this is empty.
 */
export const GOOGLE_CLIENT_ID: string =
  "48040763887-qngsd9rahtnb5g042m5mnmft8ka5o7nb.apps.googleusercontent.com";

/** Google refuses sign-in inside app browsers such as Instagram's, so people must leave them. */
export function isInAppBrowser(userAgent: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|Barcelona|Line\/|MicroMessenger|; wv\)/i.test(userAgent);
}
