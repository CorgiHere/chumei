"use client";

import { FormEvent, useEffect, useState } from "react";
import { getSiteFlagsAdminEndpoint, type SiteFlagsPayload } from "@/lib/site-flags";

type FlagKey = "joinTape" | "joinSpin" | "joinFab" | "joinFooter" | "joinAbout";

const FLAG_ROWS: Array<{ key: FlagKey; title: string; hint: string }> = [
  {
    key: "joinTape",
    title: "封鎖條",
    hint: "進站時整頁拉過的黃色封鎖線動畫。",
  },
  {
    key: "joinSpin",
    title: "按鈕旋轉",
    hint: "右下角按鈕持續晃動、翻轉。關閉後按鈕靜止。",
  },
  {
    key: "joinFab",
    title: "右下角加入竹梅",
    hint: "畫面右下角的黃色「加入竹梅」按鈕。",
  },
  {
    key: "joinFooter",
    title: "頁尾加入我們",
    hint: "頁尾「參與」裡的加入我們連結。",
  },
  {
    key: "joinAbout",
    title: "關於頁加入圖示",
    hint: "關於竹梅頁社群列的加入圖示。",
  },
];

async function adminFetch(init?: RequestInit) {
  return fetch(getSiteFlagsAdminEndpoint(), {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

function fromPayload(data: Partial<SiteFlagsPayload>) {
  return {
    joinFab: data.joinFab !== false,
    joinTape: data.joinTape !== false,
    joinSpin: data.joinSpin !== false,
    joinFooter: data.joinFooter !== false,
    joinAbout: data.joinAbout !== false,
  };
}

function loginErrorMessage(error: string | undefined) {
  if (error === "rate_limited") return "嘗試太多次，請 15 分鐘後再試。";
  if (error === "admin_unconfigured") return "後台尚未設定密碼。";
  if (error === "mail_unconfigured") return "驗證碼寄不出來，請在 Cloudflare 設定 RESEND_API_KEY。";
  if (error === "bad_login") return "密碼或驗證碼不對，或驗證碼已過期。";
  return "無法登入，請在 chumei.org 開啟此頁再試一次。";
}

export function SiteFlagsAdmin() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<FlagKey | null>(null);
  const [flags, setFlags] = useState(fromPayload({}));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    (async () => {
      try {
        const res = await adminFetch({ signal: controller.signal });
        if (cancelled) return;
        if (res.status === 401) {
          setAuthed(false);
          return;
        }
        if (res.status === 503) {
          setError("後台密碼尚未在 Cloudflare 設定 PUNCHBOARD_ADMIN_SECRET。");
          return;
        }
        if (!res.ok) {
          setError("無法連到後台 API。請在 chumei.org 開啟此頁。");
          return;
        }
        const data = (await res.json()) as Partial<SiteFlagsPayload>;
        setFlags(fromPayload(data));
        setAuthed(true);
      } catch {
        setError("無法連到後台 API。請在 chumei.org 開啟此頁。");
      } finally {
        window.clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSigningIn(true);
    try {
      const res = await adminFetch({
        method: "POST",
        body: JSON.stringify(
          codeSent ? { action: "login", password, code } : { action: "challenge", password },
        ),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(loginErrorMessage(data.error));
        return;
      }
      if (!codeSent) {
        setCodeSent(true);
        return;
      }
      setPassword("");
      setCode("");
      setCodeSent(false);
      const next = await adminFetch();
      if (next.ok) {
        const data = (await next.json()) as Partial<SiteFlagsPayload>;
        setFlags(fromPayload(data));
      }
      setAuthed(true);
    } catch {
      setError(loginErrorMessage(undefined));
    } finally {
      setSigningIn(false);
    }
  }

  async function logout() {
    await adminFetch({ method: "POST", body: JSON.stringify({ action: "logout" }) });
    setAuthed(false);
  }

  async function save(key: FlagKey, value: boolean) {
    const previous = flags;
    const next = { ...flags, [key]: value };
    setError("");
    setNotice("");
    setSaving(key);
    setFlags(next);
    try {
      const res = await adminFetch({
        method: "POST",
        body: JSON.stringify({ action: "save", ...next }),
      });
      if (res.status === 401) {
        setAuthed(false);
        setError("登入已過期，請再登入一次。");
        setFlags(previous);
        return;
      }
      if (!res.ok) {
        setFlags(previous);
        setError("儲存失敗，請再試一次。");
        return;
      }
      const row = FLAG_ROWS.find((item) => item.key === key);
      setNotice(`已${value ? "開啟" : "關閉"}「${row?.title ?? key}」。`);
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted">檢查登入狀態…</p>;
  }

  if (!authed) {
    return (
      <form onSubmit={login} className="card max-w-md space-y-4 p-6">
        <p className="text-sm text-muted">
          分開控制封鎖條動畫、按鈕旋轉、加入竹梅按鈕是否顯示。密碼與拳擊機後台相同。
        </p>
        <label className="block text-sm font-bold" htmlFor="manage-pass">
          後台密碼
        </label>
        <input
          id="manage-pass"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setCodeSent(false);
            setCode("");
          }}
          className="w-full border-2 border-white/20 bg-ink px-3 py-3 text-chalk outline-none focus:border-brand-yellow"
        />
        {codeSent ? (
          <>
            <p role="status" className="text-sm text-brand-yellow">
              密碼正確的話，驗證碼已寄到籌委會信箱，10 分鐘內有效。
            </p>
            <label className="block text-sm font-bold" htmlFor="manage-code">
              驗證碼
            </label>
            <input
              id="manage-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full border-2 border-white/20 bg-ink px-3 py-3 text-chalk outline-none focus:border-brand-yellow"
            />
          </>
        ) : null}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="btn-primary"
            disabled={signingIn || !password || (codeSent && code.length !== 6)}
          >
            {signingIn ? "處理中…" : codeSent ? "進入後台" : "寄送驗證碼"}
          </button>
          {codeSent ? (
            <button
              type="button"
              className="btn-dark-outline"
              onClick={() => {
                setCodeSent(false);
                setCode("");
                setError("");
              }}
            >
              重新寄送
            </button>
          ) : null}
        </div>
      </form>
    );
  }

  return (
    <div className="card max-w-xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black">加入竹梅效果</h2>
        <button type="button" className="btn-dark-outline text-sm" onClick={logout}>
          登出
        </button>
      </div>
      <p className="text-sm text-muted">各項可分開開關。改完後重新整理前台即可看到。</p>
      <ul className="space-y-5">
        {FLAG_ROWS.map((row) => {
          const on = flags[row.key];
          return (
            <li
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 first:border-t-0 first:pt-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black">{row.title}</p>
                <p className="mt-1 text-sm text-muted">{row.hint}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`${row.title}，目前${on ? "開" : "關"}`}
                disabled={saving !== null}
                onClick={() => void save(row.key, !on)}
                className={`flex h-11 w-[88px] shrink-0 items-center border-2 p-1 font-mono-ui text-[11px] font-bold tracking-widest ${
                  on
                    ? "border-brand-yellow bg-brand-yellow text-ink"
                    : "border-white/35 bg-ink text-muted"
                }`}
              >
                {on ? (
                  <>
                    <span className="flex-1 text-center">開</span>
                    <span className="h-full w-8 bg-ink" aria-hidden />
                  </>
                ) : (
                  <>
                    <span className="h-full w-8 bg-white/35" aria-hidden />
                    <span className="flex-1 text-center">關</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {notice ? <p className="text-sm text-brand-yellow">{notice}</p> : null}
    </div>
  );
}
