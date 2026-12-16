export type PathChoice = "qingjiao" | "jiaoqing";

export type PathVoteCounts = {
  qingjiao: number;
  jiaoqing: number;
  ready: boolean;
};

export const PATH_VOTE_STORAGE_KEY = "chumei-path-vote-v3";
export const PATH_VOTE_VOTER_KEY = "chumei-path-voter-v3";
export const PATH_VOTE_COOKIE = "chumei-path-voter-v3";

export const PATH_OPTIONS: Record<PathChoice, { name: string }> = {
  qingjiao: { name: "清交小徑" },
  jiaoqing: { name: "交清小徑" },
};

export function emptyCounts(ready = false): PathVoteCounts {
  return { qingjiao: 0, jiaoqing: 0, ready };
}

export function getVoteEndpoint(): string {
  if (typeof window === "undefined") return "https://chumei.org/api/path-vote/";
  const host = window.location.hostname;
  if (host === "chumei.org" || host.endsWith(".pages.dev")) {
    return "/api/path-vote/";
  }
  return "https://chumei.org/api/path-vote/";
}

export function readStoredChoice(): PathChoice | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(PATH_VOTE_STORAGE_KEY);
  return value === "qingjiao" || value === "jiaoqing" ? value : null;
}

export function storeChoice(choice: PathChoice) {
  window.localStorage.setItem(PATH_VOTE_STORAGE_KEY, choice);
}

/** Id given to browsers that voted before Google sign-in; new visitors have none. */
export function readLegacyVoterId(): string {
  if (typeof window === "undefined") return "";
  return (
    window.localStorage.getItem(PATH_VOTE_VOTER_KEY) || readCookie(PATH_VOTE_COOKIE) || ""
  );
}

function readCookie(name: string) {
  const prefix = `${name}=`;
  const hit = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return hit ? decodeURIComponent(hit.slice(prefix.length)) : null;
}
