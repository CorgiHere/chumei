export type PunchGender = "male" | "female";
export type PunchSchool = "NTHU" | "NYCU" | "OTHER";
export type PunchNameMode = "legal" | "nick";

export type PunchEntry = {
  id: string;
  name: string;
  score: number;
  school: PunchSchool;
  schoolOther?: string;
  department: string;
  gender: PunchGender;
  updatedAt: string;
  legalName?: string;
  nickname?: string;
  nameMode?: PunchNameMode;
};

export type PunchRegistrant = {
  id: string;
  legalName: string;
  nickname: string;
  nameMode: PunchNameMode;
  school: PunchSchool;
  schoolOther?: string;
  department: string;
  gender: PunchGender;
  contact: string;
};

export type RankedPunchEntry = PunchEntry & { rank: number };

export type PunchCue = {
  id: string;
  nonce: string;
};

export type PunchBattle = Record<"NTHU" | "NYCU", Record<PunchGender, number>>;

export type PunchboardPayload = {
  ready: boolean;
  eventName: string;
  endAt: string;
  updatedAt: string;
  male: RankedPunchEntry[];
  female: RankedPunchEntry[];
  /** null when the API predates this field; the page hides the battle instead of showing 0. */
  battle: PunchBattle | null;
  cue?: PunchCue | null;
};

export const PUNCHBOARD_DEFAULT_NAME = "詐騙來電，Whoscall 開扁";
export const PUNCHBOARD_DEFAULT_END_AT = "2026-11-17T23:59:00+08:00";
export const PUNCHBOARD_START_AT = "2026-11-17T00:00:00+08:00";
export const PUNCH_SCORE_MAX = 999;
export const PUNCH_CUE_DELAY_MS = 3000;

export function clipPunchScore(value: unknown) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(PUNCH_SCORE_MAX, n);
}

export function parsePunchCue(raw: unknown): PunchCue | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<PunchCue>;
  const id = normalizePlayerId(String(item.id ?? ""));
  const nonce = String(item.nonce ?? "").trim().slice(0, 80);
  if (!id || !nonce) return null;
  return { id, nonce };
}

export const PUNCH_SCHOOL_LABEL: Record<PunchSchool, string> = {
  NTHU: "清大",
  NYCU: "交大",
  OTHER: "其他",
};

export function punchSchoolDisplay(entry: {
  school: PunchSchool;
  schoolOther?: string;
}) {
  if (entry.school === "NTHU") return "清大";
  if (entry.school === "NYCU") return "交大";
  const custom = (entry.schoolOther ?? "").trim();
  return custom || "其他";
}

export const PUNCH_GENDER_LABEL: Record<PunchGender, string> = {
  male: "男性",
  female: "女性",
};

export function getPunchboardEndpoint(): string {
  if (typeof window === "undefined") return "https://chumei.org/api/punchboard/";
  const host = window.location.hostname;
  if (host === "chumei.org" || host.endsWith(".pages.dev")) {
    return "/api/punchboard/";
  }
  return "https://chumei.org/api/punchboard/";
}

/** Admin cookie is same-origin only — use https://chumei.org/punchboard/admin/ */
export function getPunchboardAdminEndpoint(): string {
  return "/api/punchboard/admin/";
}

export function getPunchboardLookupEndpoint() {
  if (typeof window === "undefined") return "https://chumei.org/api/punchboard/lookup/";
  const host = window.location.hostname;
  if (host === "chumei.org" || host.endsWith(".pages.dev")) {
    return "/api/punchboard/lookup/";
  }
  return "https://chumei.org/api/punchboard/lookup/";
}

export function emptyPunchboard(): PunchboardPayload {
  return {
    ready: false,
    eventName: PUNCHBOARD_DEFAULT_NAME,
    endAt: PUNCHBOARD_DEFAULT_END_AT,
    updatedAt: "",
    male: [],
    female: [],
    battle: { NTHU: { male: 0, female: 0 }, NYCU: { male: 0, female: 0 } },
    cue: null,
  };
}

export function normalizePersonName(name: string) {
  return name
    .normalize("NFKC")
    .replace(/[・·‧．.．\-—–_]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export function normalizePlayerId(id: string) {
  return id.normalize("NFKC").trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizePhone(raw: string) {
  let token = raw.normalize("NFKC").trim();
  if (token.startsWith("+886")) token = `0${token.slice(4)}`;
  else if (/^886/.test(token.replace(/\D/g, "")) && token.replace(/\D/g, "").length >= 11) {
    token = `0${token.replace(/\D/g, "").slice(3)}`;
  }
  token = token.replace(/\D/g, "");
  if (token.length === 9 && token.startsWith("9")) token = `0${token}`;
  return token;
}

export function personKey(entry: { id?: string; name: string; gender: PunchGender }) {
  const id = normalizePlayerId(entry.id ?? "");
  if (id) return `id:${id}`;
  return `${entry.gender}:${normalizePersonName(entry.name)}`;
}

export function punchNickname(row?: {
  nickname?: string | null;
  legalName?: string | null;
  name?: string | null;
} | null) {
  if (!row) return "";
  const extra = row as Record<string, unknown>;
  const direct = [row.nickname, extra.nickName, extra["暱稱"]]
    .map((value) => String(value ?? "").trim())
    .find((value) => value && value !== "0" && value !== "-" && value !== "無");
  const fromNickField = splitLegalAndNick(direct ?? "", "");
  const split = splitLegalAndNick(String(row.legalName ?? ""), fromNickField.nickname || direct || "");
  if (split.nickname) return split.nickname;
  const name = String(row.name ?? "").trim();
  if (name && split.legalName && name !== split.legalName) return name.slice(0, 40);
  return "";
}

export function splitLegalAndNick(legalName: string, nickname: string) {
  let legal = legalName.trim().replace(/^本名[\s　]*/, "");
  let nick = nickname.trim();
  if (!nick || nick === "0" || nick === "-" || nick === "無") nick = "";
  const parts = legal.split(/暱\s*稱|昵\s*稱|昵\s*称/);
  if (parts.length >= 2) {
    legal = parts[0].trim() || legal;
    if (!nick) nick = parts.slice(1).join("").trim();
  }
  return { legalName: legal.slice(0, 40), nickname: nick.slice(0, 40) };
}

export function punchLegalName(row?: { legalName?: string | null; name?: string | null } | null) {
  const split = splitLegalAndNick(String(row?.legalName ?? ""), "");
  return split.legalName || String(row?.name ?? "").trim();
}

export function punchDisplayName(row: {
  legalName?: string;
  nickname?: string;
  nameMode?: PunchNameMode;
  name?: string;
}) {
  const nick = punchNickname(row);
  if (row.nameMode === "nick" && nick) return nick;
  const legal = punchLegalName(row);
  if (legal) return legal;
  return (row.name ?? "").trim();
}

export function uniqueByPerson<T extends PunchEntry>(entries: T[]): T[] {
  const best = new Map<string, T>();
  for (const entry of entries) {
    const key = personKey(entry);
    const prev = best.get(key);
    if (!prev) {
      best.set(key, entry);
      continue;
    }
    const betterScore = entry.score > prev.score;
    const sameScoreEarlier =
      entry.score === prev.score && entry.updatedAt.localeCompare(prev.updatedAt) < 0;
    if (betterScore || sameScoreEarlier) {
      best.set(key, { ...entry, id: prev.id });
    }
  }
  return [...best.values()];
}

export function rankEntries(entries: PunchEntry[]): RankedPunchEntry[] {
  return uniqueByPerson(entries)
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.updatedAt.localeCompare(b.updatedAt);
    })
    .slice(0, 10)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function matchesQuery(entry: PunchEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    entry.id,
    entry.name,
    entry.legalName,
    entry.nickname,
    entry.department,
    entry.school,
    entry.schoolOther,
    PUNCH_SCHOOL_LABEL[entry.school],
    punchSchoolDisplay(entry),
  ]
    .join(" ")
    .toLowerCase()
    .includes(q);
}
