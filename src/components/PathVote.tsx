"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  clearSignIn,
  emptyCounts,
  getVoteEndpoint,
  PATH_OPTIONS,
  readLegacyVoterId,
  readSession,
  readStoredChoice,
  storeChoice,
  storeSession,
  type PathChoice,
  type PathVoteCounts,
} from "@/lib/path-vote";
import { appPath, cn, withBasePath } from "@/lib/utils";
import { GoogleSignIn } from "./GoogleSignIn";
import { useSchoolOrder } from "./SchoolOrder";

const REFRESH_MS = 20_000;

const CARD_ART = {
  qingjiao: {
    src: "/images/path-vote/nthu-gate.avif",
    position: "18% 78%",
  },
  jiaoqing: {
    src: "/images/path-vote/nycu-tower.avif",
    position: "88% 72%",
  },
} as const;

const TICKER = [
  "一徑各表，沒有共識",
  "一個 Google 帳號一票",
  "即時票數公開",
  "隨時可改票",
];

const TICKER_LOOP = Array.from({ length: TICKER.length * 3 }, (_, i) => ({
  id: `ticker-${i}`,
  label: TICKER[i % TICKER.length],
}));

async function fetchCounts(): Promise<PathVoteCounts | null> {
  try {
    const res = await fetch(getVoteEndpoint(), { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<PathVoteCounts>;
    if (data.ready === false) return null;
    if (typeof data.qingjiao !== "number" || typeof data.jiaoqing !== "number") {
      return null;
    }
    return {
      qingjiao: data.qingjiao,
      jiaoqing: data.jiaoqing,
      ready: true,
    };
  } catch {
    return null;
  }
}

type VoteResult =
  | { ok: true; counts: PathVoteCounts; you: PathChoice; session?: string }
  | { ok: false; error: string };

async function submitVote(
  choice: PathChoice,
  proof: { credential: string } | { session: string },
): Promise<VoteResult> {
  let voter = "";
  try {
    voter = readLegacyVoterId();
  } catch {
    // Browser storage can be disabled; the Google account alone is enough.
  }
  try {
    const res = await fetch(getVoteEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choice, voter, ...proof }),
    });
    const data = (await res.json()) as Partial<PathVoteCounts> & {
      you?: PathChoice;
      session?: string;
      error?: string;
    };
    if (
      !res.ok ||
      typeof data.qingjiao !== "number" ||
      typeof data.jiaoqing !== "number" ||
      !data.you
    ) {
      return { ok: false, error: data.error ?? "unavailable" };
    }
    return {
      ok: true,
      counts: { qingjiao: data.qingjiao, jiaoqing: data.jiaoqing, ready: true },
      you: data.you,
      session: data.session,
    };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

function formatVotes(n: number) {
  return n.toLocaleString("en-US");
}

export function PathVote({ headingLevel = "h2" }: { headingLevel?: "h1" | "h2" }) {
  const { setOrder } = useSchoolOrder();
  const [counts, setCounts] = useState<PathVoteCounts>(emptyCounts());
  const [choice, setChoice] = useState<PathChoice | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [picked, setPicked] = useState<PathChoice | null>(null);
  const [pendingChoice, setPendingChoice] = useState<PathChoice | null>(null);
  const [notice, setNotice] = useState("");
  const [checkedCounts, setCheckedCounts] = useState(false);
  const voteVersion = useRef(0);
  const votingRef = useRef(false);
  const sessionRef = useRef("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        sessionRef.current = readSession();
        const stored = sessionRef.current ? readStoredChoice() : null;
        setChoice(stored);
        if (stored) setOrder(stored);
      } catch {
        // Voting can still report a result when browser storage is disabled.
      } finally {
        setHydrated(true);
      }
    });

    let cancelled = false;

    const refresh = async () => {
      if (votingRef.current || document.visibilityState === "hidden") return;
      const version = voteVersion.current;
      const live = await fetchCounts();
      if (cancelled || votingRef.current || version !== voteVersion.current) return;
      setCheckedCounts(true);
      if (live) setCounts(live);
    };

    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [setOrder]);

  const total = counts.qingjiao + counts.jiaoqing;
  const qingShare = total === 0 ? 50 : (counts.qingjiao / total) * 100;
  const Heading = headingLevel;

  function pick(next: PathChoice) {
    if (votingRef.current || !hydrated || choice === next) return;
    if (sessionRef.current) {
      void vote(next, { session: sessionRef.current });
      return;
    }
    setPicked(next);
    setNotice("");
  }

  async function vote(next: PathChoice, proof: { credential: string } | { session: string }) {
    if (votingRef.current) return;
    votingRef.current = true;
    voteVersion.current += 1;
    setPendingChoice(next);
    setNotice("");

    const result = await submitVote(next, proof);
    if (result.ok) {
      if (result.session) sessionRef.current = result.session;
      setCounts(result.counts);
      setChoice(result.you);
      setPicked(null);
      setNotice(`已投給${PATH_OPTIONS[result.you].name}，可以隨時改票。`);
      try {
        storeChoice(result.you);
        if (result.session) storeSession(result.session);
        setOrder(result.you);
      } catch {
        // The server has already accepted this vote.
      }
    } else if (result.error === "login_invalid") {
      signOut();
      setPicked(next);
      setNotice("登入已過期，請再登入一次。");
    } else {
      setNotice(
        result.error === "rate_limited"
          ? "今天改票太多次了，明天再來。"
          : "投票沒有送出，請稍後再試一次。",
      );
    }

    votingRef.current = false;
    setPendingChoice(null);
  }

  /** Forgets the sign-in on this browser only; the vote itself stays counted. */
  function signOut() {
    sessionRef.current = "";
    setChoice(null);
    setPicked(null);
    setNotice("");
    try {
      clearSignIn();
    } catch {
      // Nothing was stored.
    }
  }

  // Light up the tapped side at once; a failed vote falls back to the saved choice.
  const shown = pendingChoice ?? choice;
  const status = pendingChoice
    ? `正在送出${PATH_OPTIONS[pendingChoice].name}的投票…`
    : notice || (choice ? `你投給${PATH_OPTIONS[choice].name}，可以隨時改票。` : "");

  return (
    <div data-keep-order>
      <div className="container-main">
        <Heading className="display-title text-[clamp(28px,5vw,56px)] leading-[1.15]">
          一徑各表 <span className="mark">沒有共識</span>
        </Heading>
      </div>

      <div className="container-main mt-8 md:mt-10">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr]">
          <ChoiceCard
            side="qingjiao"
            selected={shown === "qingjiao"}
            picked={picked === "qingjiao"}
            busy={!hydrated || pendingChoice !== null}
            onPick={() => pick("qingjiao")}
          />
          <Versus />
          <ChoiceCard
            side="jiaoqing"
            selected={shown === "jiaoqing"}
            picked={picked === "jiaoqing"}
            busy={!hydrated || pendingChoice !== null}
            onPick={() => pick("jiaoqing")}
          />
        </div>

        <p role="status" className="mt-3 min-h-7 text-sm text-chalk">
          {status}
          {choice && !pendingChoice ? (
            <button
              type="button"
              onClick={signOut}
              className="ml-3 cursor-pointer text-muted underline underline-offset-4"
            >
              登出
            </button>
          ) : null}
        </p>

        {picked && !pendingChoice ? (
          <div className="mt-2 mb-6 border-l-4 border-brand-yellow bg-dark-gray p-5">
            <p className="mb-4 font-bold">登入後投給{PATH_OPTIONS[picked].name}</p>
            <GoogleSignIn onCredential={(credential) => void vote(picked, { credential })} />
            <Link
              href={appPath("/privacy")}
              className="mt-3 inline-block text-xs text-muted underline underline-offset-4"
            >
              隱私權政策
            </Link>
          </div>
        ) : null}

        <div className="mt-2 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm text-chalk">
            <p className="border-l-4 border-nthu pl-2">
              清交票數 <strong className="font-num block text-2xl">{counts.ready ? formatVotes(counts.qingjiao) : "—"}</strong>
            </p>
            <p className="border-r-4 border-nycu pr-2 text-right">
              交清票數 <strong className="font-num block text-2xl">{counts.ready ? formatVotes(counts.jiaoqing) : "—"}</strong>
            </p>
          </div>
          {counts.ready ? (
            <div
              className="flex h-3.5 overflow-hidden rounded-full border border-chalk"
              aria-hidden="true"
            >
              <span className="bg-nthu" style={{ flexGrow: qingShare }} />
              <span className="w-px shrink-0 bg-chalk" />
              <span className="bg-nycu" style={{ flexGrow: 100 - qingShare }} />
            </div>
          ) : (
            <p className="text-sm text-muted">{checkedCounts ? "目前無法顯示票數，系統會自動重新讀取。" : "正在讀取票數…"}</p>
          )}
        </div>
      </div>

      <div
        className="mt-6 overflow-hidden bg-brand-yellow text-ink md:mt-8"
        aria-hidden
      >
        <div className="ticker-track text-ink">
          {TICKER_LOOP.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center whitespace-nowrap"
            >
              <span className="px-5">✦</span>
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Versus() {
  return (
    <div
      className="relative flex items-center justify-center py-3 md:w-12 md:py-0"
      aria-hidden
    >
      <span className="absolute inset-x-12 top-1/2 h-px bg-white/20 md:inset-x-auto md:inset-y-5 md:left-1/2 md:h-auto md:w-px" />
      <span className="relative bg-ink px-2.5 font-num text-[13px] font-bold tracking-[0.16em] text-brand-yellow">
        vs
      </span>
    </div>
  );
}

function ChoiceCard({
  side,
  selected,
  picked,
  busy,
  onPick,
}: {
  side: PathChoice;
  selected: boolean;
  picked: boolean;
  busy: boolean;
  onPick: () => void;
}) {
  const isQing = side === "qingjiao";
  const prefix = isQing ? "清交" : "交清";
  const art = CARD_ART[side];

  return (
    <button
      type="button"
      onClick={onPick}
      aria-disabled={busy || selected}
      aria-pressed={selected || picked}
      aria-label={selected ? `已投${prefix}小徑` : `選擇${prefix}小徑`}
      className={cn(
        "relative isolate flex min-h-[176px] items-center justify-center overflow-hidden rounded-[20px] border px-8 py-12 text-white transition-colors md:min-h-[220px]",
        selected
          ? isQing
            ? "border-nthu bg-nthu"
            : "border-nycu bg-nycu"
          : picked
            ? "border-brand-yellow bg-[#161616]"
            : "border-white/25 bg-[#161616] hover:border-white/40",
      )}
    >
      <img
        src={withBasePath(art.src)}
        alt=""
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full object-cover transition-[opacity,filter] duration-300",
          selected ? "opacity-70" : "opacity-40 grayscale",
        )}
        style={{ objectPosition: art.position }}
        loading="lazy"
        decoding="async"
      />
      <span className="display-title relative z-10 bg-ink/90 px-3 py-1 text-[clamp(28px,4vw,44px)] [font-synthesis:weight]">
        {prefix}小徑
      </span>
      {selected && (
        <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-[8px] bg-brand-yellow px-2.5 py-1.5 font-sans text-[12px] font-bold tracking-[0.04em] text-ink">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path
              d="M1.8 6.2 4.6 9 10.2 3"
              stroke="currentColor"
              strokeWidth="1.8"
              fill="none"
            />
          </svg>
          已投
        </span>
      )}
    </button>
  );
}
