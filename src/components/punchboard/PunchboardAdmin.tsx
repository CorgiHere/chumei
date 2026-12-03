"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Press_Start_2P } from "next/font/google";
import localFont from "next/font/local";
import {
  clipPunchScore,
  getPunchboardAdminEndpoint,
  normalizePlayerId,
  PUNCH_GENDER_LABEL,
  PUNCH_SCORE_MAX,
  punchDisplayName,
  punchLegalName,
  punchNickname,
  punchSchoolDisplay,
  PUNCH_SCHOOL_LABEL,
  PUNCHBOARD_DEFAULT_END_AT,
  PUNCHBOARD_DEFAULT_NAME,
  uniqueByPerson,
  type PunchEntry,
  type PunchGender,
  type PunchNameMode,
  type PunchRegistrant,
  type PunchSchool,
} from "@/lib/punchboard";
import { cn, withBasePath } from "@/lib/utils";
import { ArcadeCabinet, PunchBrandLockup } from "./ArcadeCabinet";
import { useSchoolSides } from "../SchoolOrder";

const pressStart = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const fusionPixel = localFont({
  src: "../../../public/fonts/fusion-pixel-12px-zh-tw.woff2",
  display: "swap",
});

type AdminState = {
  eventName: string;
  endAt: string;
  entries: PunchEntry[];
  roster: PunchRegistrant[];
};

type AdminListRow = PunchEntry & { hasScore: boolean; boardRank: number | null };

const blankForm = {
  id: "",
  score: "",
  nameMode: "legal" as PunchNameMode,
};

const blankRegistrant = {
  id: "",
  legalName: "",
  nickname: "",
  nameMode: "legal" as PunchNameMode,
  school: "NTHU" as PunchSchool,
  schoolOther: "",
  department: "",
  gender: "male" as PunchGender,
  contact: "",
};

async function adminFetch(init?: RequestInit) {
  return fetch(getPunchboardAdminEndpoint(), {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

function authErrorMessage(error: string | undefined, status: number) {
  if (status === 503 || error === "admin_unconfigured") {
    return "後台密碼尚未在 Cloudflare 設定 PUNCHBOARD_ADMIN_SECRET。";
  }
  if (error === "kv_missing") return "後台資料庫尚未接上，請稍後再試。";
  if (error === "mail_unconfigured") {
    return "驗證碼寄不出來。請在 Cloudflare 設定 RESEND_API_KEY。";
  }
  if (error === "mail_failed") {
    return "驗證碼寄送失敗。請看垃圾郵件，或確認 Resend 網域與 PUNCHBOARD_MAIL_FROM。";
  }
  if (error === "rate_limited") return "嘗試太多次，請 15 分鐘後再試。";
  if (error === "bad_login" || error === "bad_code" || error === "bad_password") {
    return "";
  }
  if (error === "forbidden") return "請從 https://chumei.org/punchboard/admin/ 開啟此頁。";
  return "無法連到後台 API。請在 chumei.org 開啟此頁。";
}

export function PunchboardAdmin() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [board, setBoard] = useState<AdminState>({
    eventName: PUNCHBOARD_DEFAULT_NAME,
    endAt: PUNCHBOARD_DEFAULT_END_AT,
    entries: [],
    roster: [],
  });
  const [form, setForm] = useState(blankForm);
  const [registrantForm, setRegistrantForm] = useState(blankRegistrant);
  const [rosterText, setRosterText] = useState("");
  const [contactId, setContactId] = useState("");
  const [query, setQuery] = useState("");
  const [mailTo, setMailTo] = useState("chu.mei.committee+punchboard@gmail.com");
  const [mailing, setMailing] = useState(false);
  const cueTimerRef = useRef(0);
  const [firstCampus, secondCampus] = useSchoolSides(
    { value: "NTHU" as PunchSchool, label: "清大" },
    { value: "NYCU" as PunchSchool, label: "交大" },
  );

  useEffect(() => {
    let cancelled = false;
    void adminFetch()
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const boardData = (await res.json()) as AdminState;
        if (cancelled) return;
        setBoard({
          eventName: boardData.eventName,
          endAt: boardData.endAt,
          entries: boardData.entries ?? [],
          roster: boardData.roster ?? [],
        });
        setAuthed(true);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredByGender = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (e: PunchEntry) =>
      !q ||
      [
        e.id,
        e.name,
        e.legalName,
        e.nickname,
        e.department,
        e.schoolOther,
        PUNCH_SCHOOL_LABEL[e.school],
        punchSchoolDisplay(e),
        PUNCH_GENDER_LABEL[e.gender],
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    const sortRows = (gender: PunchGender) => {
      const scored = new Map(
        uniqueByPerson(board.entries)
          .filter((row) => row.gender === gender)
          .map((row) => [normalizePlayerId(row.id), row]),
      );
      const seen = new Set<string>();
      const merged: AdminListRow[] = [];
      for (const person of board.roster.filter((row) => row.gender === gender)) {
        const id = normalizePlayerId(person.id);
        seen.add(id);
        const hit = scored.get(id);
        merged.push(
          hit && hit.score > 0
            ? { ...hit, hasScore: true, boardRank: null }
            : {
                id,
                name: punchDisplayName(person),
                legalName: person.legalName,
                nickname: person.nickname,
                nameMode: person.nameMode,
                score: 0,
                school: person.school,
                schoolOther: person.schoolOther ?? "",
                department: person.department,
                gender: person.gender,
                updatedAt: "",
                hasScore: false,
                boardRank: null,
              },
        );
      }
      for (const hit of scored.values()) {
        if (seen.has(normalizePlayerId(hit.id)) || hit.score <= 0) continue;
        merged.push({ ...hit, hasScore: true, boardRank: null });
      }
      const visible = merged.filter(match);
      visible.sort((a, b) => {
        if (a.hasScore !== b.hasScore) return a.hasScore ? -1 : 1;
        if (b.score !== a.score) return b.score - a.score;
        return a.id.localeCompare(b.id);
      });
      let rank = 0;
      return visible.map((row) => {
        if (!row.hasScore) return row;
        rank += 1;
        return { ...row, boardRank: rank };
      });
    };
    return { male: sortRows("male"), female: sortRows("female") };
  }, [board.entries, board.roster, query]);

  const lookedUp = useMemo(() => {
    const id = normalizePlayerId(form.id);
    if (!id) return null;
    const person = board.roster.find((row) => normalizePlayerId(row.id) === id);
    if (!person) return null;
    const scored = board.entries.find((row) => normalizePlayerId(row.id) === id);
    const nickname = punchNickname(person) || punchNickname(scored) || punchNickname({
      legalName: person.legalName,
      nickname: person.nickname,
      name: scored?.name,
    });
    return {
      ...person,
      legalName: punchLegalName(person) || person.legalName,
      nickname,
    };
  }, [board.entries, board.roster, form.id]);
  const lookupNick = (lookedUp ? punchNickname(lookedUp) : "").trim();
  const lookupLegal = (lookedUp ? punchLegalName(lookedUp) : "").trim();

  async function sendCode() {
    setError("");
    setNotice("");
    if (!password) {
      setError("請先輸入後台密碼。");
      return;
    }
    setSendingCode(true);
    try {
      const res = await adminFetch({
        method: "POST",
        body: JSON.stringify({ action: "challenge", password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(authErrorMessage(data.error, res.status));
        return;
      }
      setCodeSent(true);
      setCode("");
    } catch {
      setError("無法連到後台 API。請在 chumei.org 開啟此頁。");
    } finally {
      setSendingCode(false);
    }
  }

  async function login(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!codeSent) {
      await sendCode();
      return;
    }
    const res = await adminFetch({
      method: "POST",
      body: JSON.stringify({ action: "login", password, code }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      const message = authErrorMessage(data.error, res.status);
      if (message) setError(message);
      return;
    }
    setPassword("");
    setCode("");
    setCodeSent(false);
    setAuthed(true);
    const next = await adminFetch();
    if (next.ok) {
      const boardData = (await next.json()) as AdminState;
      setBoard({
        eventName: boardData.eventName,
        endAt: boardData.endAt,
        entries: boardData.entries ?? [],
        roster: boardData.roster ?? [],
      });
    }
  }

  async function logout() {
    await adminFetch({ method: "POST", body: JSON.stringify({ action: "logout" }) });
    setAuthed(false);
    setPassword("");
    setCode("");
    setCodeSent(false);
    setForm(blankForm);
  }

  async function cueRank(row: PunchEntry, rank: number) {
    window.clearTimeout(cueTimerRef.current);
    setError("");
    setNotice(`第${rank}名 ${row.name}，即時榜上場中`);
    void postAction({ action: "cue", id: row.id }).then((ok) => {
      if (ok) setNotice(`第${rank}名 ${row.name} 已通知即時榜`);
    });
  }

  async function postAction(body: unknown) {
    setError("");
    setNotice("");
    const res = await adminFetch({ method: "POST", body: JSON.stringify(body) });
    if (res.status === 401) {
      setAuthed(false);
      setError("登入已過期，請再登入一次。");
      return false;
    }
    const data = (await res.json()) as AdminState & {
      mailed?: string;
      error?: string;
      imported?: number;
      added?: number;
      rosterCount?: number;
    };
    if (!res.ok) {
      if (data.error === "not_registered") {
        setError("這個 ID 還沒在報名名單裡，請先登錄報名資料。");
      } else if (data.error === "invalid_entry") {
        setError("分數要在 1 到 999。沒填分數不會上榜。");
      } else if (data.error === "invalid_registrant") {
        setError("報名資料不完整。ID、本名、學校、性別都要填。");
      } else if (data.error === "unknown_player") {
        setError("榜上沒有這位，無法播上場動畫。");
      } else if (data.error === "empty_roster") {
        setError("沒有可匯入的列。空白貼上不會清掉現有名單。");
      } else {
        setError("儲存失敗，請再試一次。");
      }
      return false;
    }
    setBoard({
      eventName: data.eventName,
      endAt: data.endAt,
      entries: data.entries ?? [],
      roster: data.roster ?? [],
    });
    if (typeof data.imported === "number") {
      const added = Number(data.added) || 0;
      const total = Number(data.rosterCount) || (data.roster ?? []).length;
      setNotice(
        `已合併 ${data.imported} 筆（新增 ${added} 人），名單共 ${total} 人。舊資料與分數都還在。`,
      );
    } else if (data.mailed === "sent") {
      setNotice("已更新，並把前 10 名寄到 chu.mei.committee+punchboard@gmail.com。");
    } else if (data.mailed === "unchanged") {
      setNotice("已更新。前 10 名沒變，未重寄信。");
    } else if (data.mailed === "failed") {
      setError("成績已存，但寄信失敗。請檢查 Cloudflare 的 RESEND_API_KEY。");
    } else if (data.mailed === "skipped") {
      setNotice("已更新。尚未設定寄信，前 10 名不會寄到信箱。");
    } else {
      setNotice("已更新。公開榜約十秒內會跟上。");
    }
    return true;
  }

  async function sendBoardMail(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setMailing(true);
    try {
      const res = await adminFetch({
        method: "POST",
        body: JSON.stringify({ action: "mail", to: mailTo }),
      });
      if (res.status === 401) {
        setAuthed(false);
        setError("登入已過期，請再登入一次。");
        return;
      }
      const data = (await res.json()) as {
        mailed?: string;
        mailedTo?: string;
        error?: string;
        mailError?: string;
      };
      if (data.error === "invalid_email" || res.status === 400) {
        setError("請填正確的信箱。");
        return;
      }
      if (data.mailed === "sent") {
        setNotice(`已把目前榜單寄到 ${data.mailedTo ?? mailTo}。請也看垃圾郵件。`);
        return;
      }
      if (data.mailed === "skipped") {
        setError("尚未設定 RESEND_API_KEY，無法寄信。");
        return;
      }
      const hint = data.mailError ? `（${data.mailError}）` : "";
      setError(
        `寄信失敗${hint}。要寄到籌委會信箱，請在 Resend 驗證網域，並在 Cloudflare 加 Secret PUNCHBOARD_MAIL_FROM（例如 竹梅賽即時榜 <board@mail.chumei.org>），再重新部署。測試可先改寄 Resend 註冊信箱。`,
      );
    } catch {
      setError("寄信失敗，請再試一次。");
    } finally {
      setMailing(false);
    }
  }

  if (authChecking) {
    return (
      <AdminFrame>
        <p className="text-[12px] text-white/70">載入中…</p>
      </AdminFrame>
    );
  }

  if (!authed) {
    return (
      <AdminFrame>
        <form onSubmit={login} className={panelClass}>
          <p className={cn(pressStart.className, "text-[10px] text-[#ffd54a]")}>ADMIN</p>
          <p className="text-[12px] text-white/70">
            這台電腦登入後可繼續使用。另一台電腦登入會把這台登出。
          </p>
          <label className="block text-[12px]" htmlFor="admin-pass">
            後台密碼
          </label>
          <input
            id="admin-pass"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldClass}
          />
          <label className="block text-[12px]" htmlFor="admin-code">
            驗證碼
          </label>
          <input
            id="admin-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder={codeSent ? "6 位數" : "先寄送驗證碼"}
            className={fieldClass}
          />
          {error ? <p className="text-[12px] text-[#ff6b6b]">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btnGhost}
              disabled={sendingCode}
              onClick={() => void sendCode()}
            >
              {sendingCode ? "寄送中…" : codeSent ? "重新寄送驗證碼" : "寄送驗證碼"}
            </button>
            <button type="submit" className={btnPrimary} disabled={!codeSent || code.length !== 6}>
              進入後台
            </button>
          </div>
        </form>
      </AdminFrame>
    );
  }

  return (
    <AdminFrame>
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="button" className={btnGhost} onClick={logout}>
          登出
        </button>
      </div>
      <p className="text-[12px] text-white/55">
        先填選手 ID，報名資料會自動帶出。登錄成績後即時榜會自己從下往上浮現。沒有分數的人不會出現在公開榜。分數 1–999。男生組或女生組前 10 名有變動時，會寄到 chu.mei.committee+punchboard@gmail.com。
      </p>

      <form className={panelClass} onSubmit={sendBoardMail}>
        <h2 className={cn(pressStart.className, "text-[12px] text-[#ffd54a]")}>MAIL</h2>
        <p className="text-[12px] text-white/70">
          把此刻的男女排名寄到指定信箱，用來測試寄信。不會改榜。
        </p>
        <label className="block text-[12px]" htmlFor="mail-to">
          收件信箱
        </label>
        <input
          id="mail-to"
          type="email"
          required
          value={mailTo}
          onChange={(e) => setMailTo(e.target.value)}
          className={fieldClass}
        />
        <button type="submit" className={btnPrimary} disabled={mailing}>
          {mailing ? "寄送中…" : "寄出榜單"}
        </button>
        {error ? <p className="text-[12px] text-[#ff6b6b]">{error}</p> : null}
        {notice ? <p className="text-[12px] text-[#ffd54a]">{notice}</p> : null}
      </form>

      <form
        className={panelClass}
        onSubmit={(e) => {
          e.preventDefault();
          void postAction({
            action: "saveMeta",
            eventName: board.eventName,
            endAt: board.endAt,
          });
        }}
      >
        <h2 className={cn(pressStart.className, "text-[12px] text-[#ffd54a]")}>EVENT</h2>
        <label className="block text-[12px]" htmlFor="event-name">
          活動名稱
        </label>
        <input
          id="event-name"
          value={board.eventName}
          onChange={(e) => setBoard((b) => ({ ...b, eventName: e.target.value }))}
          className={fieldClass}
        />
        <label className="block text-[12px]" htmlFor="event-end">
          結束時間（倒數用）
        </label>
        <input
          id="event-end"
          type="datetime-local"
          value={toLocalInput(board.endAt)}
          onChange={(e) =>
            setBoard((b) => ({ ...b, endAt: fromLocalInput(e.target.value) }))
          }
          className={fieldClass}
        />
        <button type="submit" className={btnPrimary}>
          儲存活動設定
        </button>
      </form>

      <form
        className={panelClass}
        onSubmit={(e) => {
          e.preventDefault();
          void postAction({
            action: "upsertRegistrant",
            registrant: registrantForm,
          }).then((ok) => {
            if (ok) setRegistrantForm(blankRegistrant);
          });
        }}
      >
        <h2 className={cn(pressStart.className, "text-[12px] text-[#ffd54a]")}>ROSTER</h2>
        <p className="text-[12px] text-white/70">
          全報名。表單填完後，在這裡幫每個人編一個 ID。聯絡方式只給籌委會看，前三名點下去才會顯示。
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="ID" htmlFor="r-id">
            <input
              id="r-id"
              required
              value={registrantForm.id}
              onChange={(e) => setRegistrantForm((f) => ({ ...f, id: e.target.value }))}
              className={fieldClass}
            />
          </Field>
          <Field label="本名" htmlFor="r-legal">
            <input
              id="r-legal"
              required
              value={registrantForm.legalName}
              onChange={(e) => setRegistrantForm((f) => ({ ...f, legalName: e.target.value }))}
              className={fieldClass}
            />
          </Field>
          <Field label="暱稱（選填）" htmlFor="r-nick">
            <input
              id="r-nick"
              value={registrantForm.nickname}
              onChange={(e) => setRegistrantForm((f) => ({ ...f, nickname: e.target.value }))}
              className={fieldClass}
            />
          </Field>
          <Field label="聯絡方式" htmlFor="r-contact">
            <input
              id="r-contact"
              value={registrantForm.contact}
              onChange={(e) => setRegistrantForm((f) => ({ ...f, contact: e.target.value }))}
              className={fieldClass}
              placeholder="電話或信箱"
            />
          </Field>
          <Field label="學校" htmlFor="r-school">
            <select
              id="r-school"
              value={registrantForm.school}
              onChange={(e) => {
                const school = e.target.value as PunchSchool;
                setRegistrantForm((f) => ({
                  ...f,
                  school,
                  schoolOther: school === "OTHER" ? f.schoolOther : "",
                }));
              }}
              className={fieldClass}
            >
              <option value={firstCampus.value} data-keep-order>
                {firstCampus.label}
              </option>
              <option value={secondCampus.value} data-keep-order>
                {secondCampus.label}
              </option>
              <option value="OTHER">其他（自行輸入）</option>
            </select>
          </Field>
          {registrantForm.school === "OTHER" ? (
            <Field label="學校名稱" htmlFor="r-school-other">
              <input
                id="r-school-other"
                required
                value={registrantForm.schoolOther}
                onChange={(e) =>
                  setRegistrantForm((f) => ({ ...f, schoolOther: e.target.value }))
                }
                className={fieldClass}
              />
            </Field>
          ) : null}
          <Field label="系所" htmlFor="r-dept">
            <input
              id="r-dept"
              value={registrantForm.department}
              onChange={(e) => setRegistrantForm((f) => ({ ...f, department: e.target.value }))}
              className={fieldClass}
            />
          </Field>
          <Field label="性別榜" htmlFor="r-gender">
            <select
              id="r-gender"
              value={registrantForm.gender}
              onChange={(e) =>
                setRegistrantForm((f) => ({ ...f, gender: e.target.value as PunchGender }))
              }
              className={fieldClass}
            >
              <option value="male">男生組</option>
              <option value="female">女生組</option>
            </select>
          </Field>
        </div>
        <button type="submit" className={btnPrimary}>
          存進報名名單
        </button>
        <label className="block text-[12px]" htmlFor="roster-paste">
          一次貼上（可含表頭：ID 姓名 暱稱 就讀學校 參賽組別 聯絡電話 電子郵件地址）。依 ID 合併，舊名單與分數會留著。
        </label>
        <textarea
          id="roster-paste"
          value={rosterText}
          onChange={(e) => setRosterText(e.target.value)}
          className={`${fieldClass} min-h-28 font-mono-ui text-[12px]`}
          placeholder={"ID\t姓名\t暱稱\t就讀學校\t參賽組別\t聯絡電話\t電子郵件地址\nT00FAKE\t測試員\t假資料\t清\t女\t0900000000\tdemo@example.com"}
        />
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            const parsed = parseRosterPaste(rosterText);
            if (parsed.length === 0) {
              setNotice("沒有可匯入的列。空白貼上不會清掉現有名單。");
              return;
            }
            void postAction({
              action: "mergeRoster",
              roster: parsed,
            }).then((ok) => {
              if (ok) setRosterText("");
            });
          }}
        >
          合併進報名名單
        </button>
        <p className="text-[12px] text-white/55">目前報名 {board.roster.length} 人。</p>
      </form>

      <form
        className={panelClass}
        onSubmit={(e) => {
          e.preventDefault();
          void postAction({
            action: "upsert",
            entry: {
              id: form.id,
              score: clipPunchScore(form.score),
              nameMode: form.nameMode,
            },
          }).then((ok) => {
            if (ok) setForm(blankForm);
          });
        }}
      >
        <h2 className={cn(pressStart.className, "text-[12px] text-[#ffd54a]")}>SCORE</h2>
        <p className="text-[12px] text-white/70">
          先輸入現場發的 ID，報名資料會自動帶出。對上名單後再填分數才會上榜。榜上顯示本名或暱稱由選手選。
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="選手 ID" htmlFor="p-id">
            <input
              id="p-id"
              required
              value={form.id}
              onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
              className={fieldClass}
              placeholder="例如 A017"
            />
          </Field>
          <Field label={`分數（0–${PUNCH_SCORE_MAX}）`} htmlFor="p-score">
            <input
              id="p-score"
              required
              inputMode="numeric"
              maxLength={3}
              value={form.score}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  score: e.target.value.replace(/\D/g, "").slice(0, 3),
                }))
              }
              className={fieldClass}
            />
          </Field>
        </div>
        {form.id.trim() ? (
          lookedUp ? (
            <div className="border-2 border-[#2ee0d6]/50 bg-[#06102f] p-4 text-[13px] text-white">
              <p className="text-[#ffd54a]">已報名　ID {lookedUp.id}</p>
              <p className="mt-2">
                本名 {lookupLegal || lookedUp.legalName}
                {lookupNick ? `　暱稱 ${lookupNick}` : ""}
              </p>
              <p className="mt-1 text-white/75">
                {punchSchoolDisplay(lookedUp)}
                {lookedUp.department ? `　${lookedUp.department}` : ""}
               　{lookedUp.gender === "male" ? "男生組" : "女生組"}
              </p>
            </div>
          ) : (
            <p className="text-[13px] text-[#ff6b6b]">這個 ID 還沒報名，不能登錄成績。</p>
          )
        ) : null}
        <fieldset className="space-y-2">
          <legend className="text-[12px]">榜上顯示</legend>
          <label className="mr-4 inline-flex items-center gap-2 text-[13px]">
            <input
              type="radio"
              name="name-mode"
              checked={form.nameMode === "legal"}
              onChange={() => setForm((f) => ({ ...f, nameMode: "legal" }))}
            />
            本名
            {lookupLegal ? `（${lookupLegal}）` : lookedUp ? `（${lookedUp.legalName}）` : ""}
          </label>
          <label key={`nick-${lookupNick || "empty"}`} className="inline-flex items-center gap-2 text-[13px]">
            <input
              type="radio"
              name="name-mode"
              checked={form.nameMode === "nick"}
              onChange={() => setForm((f) => ({ ...f, nameMode: "nick" }))}
              disabled={!lookupNick}
            />
            暱稱
            {lookupNick ? `（${lookupNick}）` : "（這位沒填暱稱）"}
          </label>
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={btnPrimary} disabled={!lookedUp}>
            登錄成績
          </button>
          <button type="button" className={btnGhost} onClick={() => setForm(blankForm)}>
            清空
          </button>
        </div>
      </form>

      {error ? <p className="text-[12px] text-[#ff6b6b]">{error}</p> : null}
      {notice ? <p className="text-[12px] text-[#ffd54a]">{notice}</p> : null}

      <div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className={cn(pressStart.className, "text-[12px] text-[#ffd54a]")}>
            {board.roster.length} PLAYERS
          </h2>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋"
            className={`${fieldClass} max-w-xs py-2`}
          />
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <EntryTable
            title="男生組"
            rows={filteredByGender.male}
            roster={board.roster}
            contactId={contactId}
            onToggleContact={setContactId}
            onCue={cueRank}
            onEdit={(row) =>
              setForm({
                id: row.id,
                score: row.hasScore ? String(row.score) : "",
                nameMode: row.nameMode === "nick" ? "nick" : "legal",
              })
            }
            onDeleteScore={(row) => {
              if (window.confirm(`刪除 ${row.name} 的分數？這個人仍會留在報名名單。`)) {
                void postAction({ action: "delete", id: row.id });
              }
            }}
            onDeleteRegistrant={(row) => {
              if (
                window.confirm(
                  `刪除 ${row.name} 的報名紀錄？分數也會一併拿掉，之後要用同一個 ID 得重新報名。`,
                )
              ) {
                void postAction({ action: "deleteRegistrant", id: row.id });
              }
            }}
          />
          <EntryTable
            title="女生組"
            rows={filteredByGender.female}
            roster={board.roster}
            contactId={contactId}
            onCue={cueRank}
            onToggleContact={setContactId}
            onEdit={(row) =>
              setForm({
                id: row.id,
                score: row.hasScore ? String(row.score) : "",
                nameMode: row.nameMode === "nick" ? "nick" : "legal",
              })
            }
            onDeleteScore={(row) => {
              if (window.confirm(`刪除 ${row.name} 的分數？這個人仍會留在報名名單。`)) {
                void postAction({ action: "delete", id: row.id });
              }
            }}
            onDeleteRegistrant={(row) => {
              if (
                window.confirm(
                  `刪除 ${row.name} 的報名紀錄？分數也會一併拿掉，之後要用同一個 ID 得重新報名。`,
                )
              ) {
                void postAction({ action: "deleteRegistrant", id: row.id });
              }
            }}
          />
        </div>
      </div>
    </div>
    </AdminFrame>
  );
}

function AdminFrame({ children }: { children: React.ReactNode }) {
  return (
    <ArcadeCabinet
      className="max-w-380"
      innerClassName={cn(fusionPixel.className, "px-5 py-6 lg:px-10")}
    >
      <div className="mb-6">
        <PunchBrandLockup />
      </div>
      <img
        src={withBasePath("/images/punchboard/event-title.webp")}
        width={960}
        height={385}
        alt="詐騙來電，Whoscall 開扁"
        className="mx-auto mb-6 w-full max-w-lg object-contain"
        style={{ imageRendering: "pixelated" }}
      />
      {children}
    </ArcadeCabinet>
  );
}

const panelClass = "space-y-4 border-4 border-[#2ee0d6]/35 p-5";
const fieldClass =
  "w-full rounded-none border-2 border-white/25 bg-[#06102f] px-3 py-3 text-white outline-none focus:border-[#ffd54a]";
const btnPrimary =
  "cursor-pointer border-4 border-[#c9a000] bg-[#ffd000] px-4 py-3 text-[#1a1400] hover:bg-[#ffe34d] disabled:opacity-60";
const btnGhost =
  "cursor-pointer border-4 border-[#2ee0d6] px-4 py-3 text-[#9ff6f2] hover:bg-[#2ee0d6] hover:text-[#06203a]";
const actionBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center px-3 text-[12px]";

function EntryTable({
  title,
  rows,
  roster,
  contactId,
  onToggleContact,
  onCue,
  onEdit,
  onDeleteScore,
  onDeleteRegistrant,
}: {
  title: string;
  rows: AdminListRow[];
  roster: PunchRegistrant[];
  contactId: string;
  onToggleContact: (id: string) => void;
  onCue: (row: PunchEntry, rank: number) => void;
  onEdit: (row: AdminListRow) => void;
  onDeleteScore: (row: PunchEntry) => void;
  onDeleteRegistrant: (row: PunchEntry) => void;
}) {
  return (
    <section>
      <h3 className="mb-3 border-b-4 border-[#ffd54a] pb-2 text-[16px]">
        {title}
        <span className="ml-2 text-[12px] text-white/45">{rows.length} 人</span>
      </h3>
      <div className="overflow-x-auto border-4 border-white/15">
        <table className="w-full min-w-140 text-left text-[12px]">
          <thead className="bg-[#06102f] text-[#ffd54a]">
            <tr>
              <th className="px-3 py-3">名次</th>
              <th className="px-3 py-3">ID</th>
              <th className="px-3 py-3">分數</th>
              <th className="px-3 py-3">顯示名</th>
              <th className="px-3 py-3">校</th>
              <th className="px-3 py-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-white/45">
                  目前沒有報名。
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const rank = row.boardRank;
                const registrant = roster.find((item) => item.id === normalizePlayerId(row.id));
                const showContact = contactId === row.id;
                const topThree = rank !== null && rank <= 3;
                return (
                  <tr key={row.id} className="border-t-2 border-white/10 hover:bg-[#2ee0d6]/15">
                    <td className="px-3 py-3">
                      {rank ? (
                        <button
                          type="button"
                          className="cursor-pointer underline decoration-[#ffd54a] underline-offset-4"
                          onClick={() => onCue(row, rank)}
                        >
                          {rank}
                        </button>
                      ) : (
                        <span className="text-white/35">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">{row.id}</td>
                    <td className={cn(pressStart.className, "px-3 py-3 text-[12px]")}>
                      {row.hasScore ? row.score : <span className="text-white/35">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        className={cn(
                          "text-left",
                          topThree && "underline decoration-[#ffd54a] underline-offset-4",
                        )}
                        onClick={() => {
                          if (!topThree) return;
                          onToggleContact(showContact ? "" : row.id);
                        }}
                      >
                        {row.name}
                      </button>
                      {topThree && showContact ? (
                        <p className="mt-1 text-[12px] text-[#ffd54a]">
                          {registrant?.contact?.trim() || "這位沒填聯絡方式"}
                        </p>
                      ) : topThree ? (
                        <p className="mt-1 text-[11px] text-white/45">點名字看聯絡方式</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">
                      {row.school === "OTHER" ? (
                        <span className="text-white/85">
                          {(row.schoolOther ?? "").trim() || "其他"}
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex size-7 items-center justify-center text-white",
                            row.school === "NTHU" ? "bg-nthu" : "bg-nycu",
                          )}
                        >
                          {row.school === "NTHU" ? "清" : "交"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={`${actionBtn} border-2 border-[#ffd54a] text-[#ffd54a] hover:bg-[#ffd54a] hover:text-[#1a1400]`}
                          onClick={() => onEdit(row)}
                        >
                          {row.hasScore ? "改分數" : "登錄分數"}
                        </button>
                        {row.hasScore ? (
                          <button
                            type="button"
                            className={`${actionBtn} border-2 border-white/35 text-white hover:bg-white hover:text-[#07133f]`}
                            onClick={() => onDeleteScore(row)}
                          >
                            刪除分數
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className={`${actionBtn} border-2 border-[#ff6b6b]/70 text-[#ff8a8a] hover:bg-[#ff6b6b] hover:text-[#1a1400]`}
                          onClick={() => onDeleteRegistrant(row)}
                        >
                          刪除報名
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function parseRosterPaste(text: string): PunchRegistrant[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const split = (line: string) => line.split(/[\t,]/).map((part) => part.trim());
  const header = detectRosterHeader(split(lines[0]));
  const body = header ? lines.slice(1) : lines;
  const rows: PunchRegistrant[] = [];
  for (const line of body) {
    const parts = split(line);
    if (parts.filter(Boolean).length < 4) continue;
    const picked = header ? pickHeaderCols(parts, header) : pickPositionalCols(parts);
    if (!picked) continue;
    const school = parseSchoolToken(picked.schoolRaw);
    const gender = parseGenderToken(picked.genderRaw);
    if (!picked.id || !picked.legalName || !school || !gender) continue;
    rows.push({
      id: picked.id,
      legalName: picked.legalName,
      nickname: cleanNickname(picked.nickname),
      nameMode: "legal",
      school: school.value,
      schoolOther: school.other,
      department: picked.department,
      gender,
      contact: picked.contact.slice(0, 120),
    });
  }
  return rows;
}

function detectRosterHeader(parts: string[]) {
  const labels = parts.map((part) => part.replace(/\s+/g, "").toLowerCase());
  const find = (...keys: string[]) =>
    labels.findIndex((part) => keys.some((key) => part.includes(key.toLowerCase())));
  const id = find("id", "編號");
  const legalName = find("姓名", "本名");
  if (id < 0 || legalName < 0) return null;
  return {
    id,
    legalName,
    nickname: find("暱稱", "昵稱"),
    school: find("就讀學校", "學校"),
    gender: find("參賽組別", "組別", "性別"),
    phone: find("聯絡電話", "電話", "手機"),
    email: find("電子郵件", "郵件", "email", "e-mail"),
    department: find("系所", "科系"),
    contact: find("聯絡方式"),
  };
}

function col(parts: string[], index: number) {
  if (index < 0) return "";
  return parts[index] ?? "";
}

function joinContact(phone: string, email: string, extra = "") {
  return [phone, email, extra].map((part) => part.trim()).filter(Boolean).join(" ");
}

function pickHeaderCols(
  parts: string[],
  header: NonNullable<ReturnType<typeof detectRosterHeader>>,
) {
  return {
    id: col(parts, header.id),
    legalName: col(parts, header.legalName),
    nickname: col(parts, header.nickname),
    schoolRaw: col(parts, header.school),
    genderRaw: col(parts, header.gender),
    department: col(parts, header.department),
    contact: joinContact(col(parts, header.phone), col(parts, header.email), col(parts, header.contact)),
  };
}

function pickPositionalCols(parts: string[]) {
  const id = parts[0] ?? "";
  const legalName = parts[1] ?? "";
  if (parseSchoolToken(parts[2] ?? "") && parseGenderToken(parts[3] ?? "")) {
    return {
      id,
      legalName,
      nickname: "",
      schoolRaw: parts[2] ?? "",
      genderRaw: parts[3] ?? "",
      department: looksLikeContact(parts[4] ?? "") ? "" : (parts[4] ?? ""),
      contact: joinContact(
        looksLikePhone(parts[4] ?? "") ? parts[4] ?? "" : "",
        looksLikeEmail(parts[5] ?? "") ? parts[5] ?? "" : "",
        !looksLikePhone(parts[4] ?? "") && !looksLikeEmail(parts[5] ?? "")
          ? [parts[4], parts[5]].filter(Boolean).join(" ")
          : parts[6] ?? "",
      ),
    };
  }
  const schoolRaw = parts[3] ?? "";
  const genderRaw = parts[4] ?? "";
  const fifth = parts[5] ?? "";
  const sixth = parts[6] ?? "";
  const phoneFirst = looksLikePhone(fifth) || looksLikeEmail(sixth);
  return {
    id,
    legalName,
    nickname: parts[2] ?? "",
    schoolRaw,
    genderRaw,
    department: phoneFirst ? "" : fifth,
    contact: phoneFirst ? joinContact(fifth, sixth) : joinContact("", "", sixth),
  };
}

function cleanNickname(value: string) {
  const token = value.trim();
  if (!token || token === "0" || token === "-" || token === "無" || /^n\/?a$/i.test(token)) {
    return "";
  }
  return token.slice(0, 40);
}

function looksLikePhone(value: string) {
  return /^0\d{8,12}$/.test(value.replace(/[-\s]/g, ""));
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function looksLikeContact(value: string) {
  return looksLikePhone(value) || looksLikeEmail(value);
}

function parseSchoolToken(value: string): { value: PunchSchool; other: string } | null {
  const token = value.trim();
  if (!token) return null;
  if (/^(清大?|清華|nthu)/i.test(token)) return { value: "NTHU", other: "" };
  if (/^(交大?|陽明交通|交通大學|nycu|nctu)/i.test(token)) return { value: "NYCU", other: "" };
  if (/^(其他|other)$/i.test(token)) return { value: "OTHER", other: "" };
  if (token.length <= 2) return null;
  return { value: "OTHER", other: token.slice(0, 40) };
}

function parseGenderToken(value: string): PunchGender | null {
  const token = value.trim();
  if (/^(女|女生|女生組|female)/i.test(token)) return "female";
  if (/^(男|男生|男生組|male)/i.test(token)) return "male";
  return null;
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-[12px]" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string) {
  if (!value) return PUNCHBOARD_DEFAULT_END_AT;
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return PUNCHBOARD_DEFAULT_END_AT;
  return d.toISOString();
}
