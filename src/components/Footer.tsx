import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/data/site";
import { withBasePath, appPath } from "@/lib/utils";
import { HazardBar } from "./HazardBar";
import { JoinEntryLink } from "./SiteFlags";
import { DownloadWhoscall } from "./punchboard/ArcadeCabinet";

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-chalk">
      <HazardBar animated={false} />
      <div className="container-main py-14">
        <div className="mb-8 flex flex-wrap justify-between gap-8">
          <div className="max-w-sm">
            <div className="mb-3 flex items-center gap-3">
              <Image
                src={withBasePath("/images/brand/chumei-logo-mark.webp")}
                alt="竹梅賽"
                width={42}
                height={42}
                className="h-10.5 w-10.5 rounded-[9px]"
              />
              <p className="text-lg font-black">{siteConfig.yearName}</p>
            </div>
            <p className="text-[13px] leading-relaxed text-muted">
              竹梅賽（Chu Mei）致力於在清交大搞一些蝦趴事，為無聊的新竹帶來最好玩的活動。學生自辦，與梅竹賽無關。
            </p>
          </div>
          <div>
            <p className="mb-2.5 font-mono-ui text-[11px] font-medium tracking-[0.18em] text-brand-yellow">
              賽事
            </p>
            <Link href={appPath("/")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              首頁
            </Link>
            <Link href={appPath("/activities")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              活動總覽
            </Link>
            <Link href={appPath("/schedule")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              賽程
            </Link>
            <Link href={appPath("/scoreboard")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              總錦標
            </Link>
            <Link href={appPath("/news")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              最新消息
            </Link>
            <Link href={appPath("/gallery")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              現場圖庫
            </Link>
            <Link href={appPath("/history")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              歷屆
            </Link>
          </div>
          <div>
            <p className="mb-2.5 font-mono-ui text-[11px] font-medium tracking-[0.18em] text-brand-yellow">
              參與
            </p>
            <JoinEntryLink
              surface="footer"
              className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow"
            >
              加入我們
            </JoinEntryLink>
            <Link href={appPath("/punchboard")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              拳擊機成績
            </Link>
            <Link href={appPath("/path-vote")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              小徑正名
            </Link>
            <Link href={appPath("/partners")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              合作提案
            </Link>
            <Link href={appPath("/contact")} className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              聯絡
            </Link>
          </div>
          <div>
            <p className="mb-2.5 font-mono-ui text-[11px] font-medium tracking-[0.18em] text-brand-yellow">
              社群
            </p>
            <a href={siteConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              Instagram @chumei2026
            </a>
            <a href={siteConfig.facebookUrl} target="_blank" rel="noopener noreferrer" className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              Facebook
            </a>
            <a href={siteConfig.linktreeUrl} target="_blank" rel="noopener noreferrer" className="block py-0.5 font-mono-ui text-[13px] text-muted no-underline hover:text-brand-yellow">
              Linktree
            </a>
            <DownloadWhoscall variant="pill" className="mt-2" />
          </div>
        </div>
        <p className="border-t border-white/15 pt-5 text-[13px] leading-relaxed text-muted">
          竹梅籌備委員會為學生自發團體，非學校組織。本站資訊以籌委會公告為準。
        </p>
        <p className="mt-4 font-mono-ui text-[11px] tracking-[0.06em] text-muted">
          © {siteConfig.year} 竹梅籌備委員會
          <Link href={appPath("/privacy")} className="ml-4 text-muted underline underline-offset-4 hover:text-brand-yellow">
            隱私權政策
          </Link>
        </p>
      </div>
    </footer>
  );
}
