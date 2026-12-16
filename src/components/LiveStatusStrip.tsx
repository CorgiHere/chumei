import Link from "next/link";
import { getActivityBySlug } from "@/data/activities";
import { siteConfig } from "@/data/site";
import { appPath } from "@/lib/utils";

const SCREAM = "12/21 23:50 清大大草坪 · 期末週大草坪大尖叫";

const items = [
  ...(getActivityBySlug("lawn-scream-december")?.status === "upcoming" ? [SCREAM] : []),
  `2026 總錦標 交大 ${siteConfig.nycuScore}：${siteConfig.nthuScore} 清大`,
  "2027 雷霆活動規劃中",
  "學生自發 · 永遠以學生為核心",
  "清大 × 交大 · NTHU × NYCU",
];

export function LiveStatusStrip() {
  const loop = [...items, ...items];
  return (
    <section
      className="overflow-hidden border-b-2 border-white/15 bg-ink text-brand-yellow"
      aria-label="最新狀態"
    >
      <div className="ticker-track">
        {loop.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="inline-flex items-center whitespace-nowrap"
          >
            <span className="px-5 font-mono-ui" aria-hidden>
              ◆
            </span>
            {label.startsWith("2026 總錦標") ? (
              <Link href={appPath("/scoreboard")} className="no-underline">
                {label}
              </Link>
            ) : label === SCREAM ? (
              <Link href={appPath("/activities/lawn-scream-december")} className="no-underline">
                {label}
              </Link>
            ) : (
              label
            )}
          </span>
        ))}
      </div>
    </section>
  );
}
