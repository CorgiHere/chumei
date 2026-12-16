"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID, isInAppBrowser } from "@/lib/google-auth";

type GoogleIdApi = {
  initialize(options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } };
  }
}

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
let loading: Promise<GoogleIdApi> | null = null;

function loadGoogle(): Promise<GoogleIdApi> {
  loading ??= new Promise<GoogleIdApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      if (api) resolve(api);
      else reject(new Error("google_unavailable"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("google_unavailable"));
    };
    document.head.append(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

/**
 * Google's own button, shared by every activity that needs one entry per person.
 * Show it only after the visitor has acted: that is when Google's script loads.
 */
export function GoogleSignIn({ onCredential }: { onCredential: (credential: string) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);
  const [inApp] = useState(
    () => typeof window !== "undefined" && isInAppBrowser(window.navigator.userAgent),
  );
  const blocked = !GOOGLE_CLIENT_ID || inApp;

  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (blocked) return;
    let cancelled = false;
    loadGoogle()
      .then((api) => {
        if (cancelled || !holder.current) return;
        api.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: ({ credential }) => {
            if (credential) callback.current(credential);
          },
        });
        holder.current.replaceChildren();
        api.renderButton(holder.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          locale: "zh_TW",
          width: 260,
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [blocked]);

  if (!GOOGLE_CLIENT_ID) return <p className="font-bold">Google 登入暫停中，請稍後再來。</p>;
  if (inApp) {
    return (
      <div role="alert">
        <p className="font-bold">請改用 Safari 或 Chrome 開啟這一頁</p>
        <p className="mt-1 text-sm text-muted">
          Google 不允許在 App 內建的瀏覽器登入。點右上角選單，選「在瀏覽器中開啟」，再回到這一頁登入。
        </p>
      </div>
    );
  }
  if (failed) {
    return (
      <p role="alert" className="text-sm text-danger">
        Google 登入載入失敗，請關閉擋廣告工具或重新整理後再試。
      </p>
    );
  }
  return <div ref={holder} className="min-h-11" />;
}
