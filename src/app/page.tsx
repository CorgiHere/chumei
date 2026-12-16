import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { LiveStatusStrip } from "@/components/LiveStatusStrip";
import { KeepPlaying } from "@/components/KeepPlaying";
import { OpenFlatBand } from "@/components/OpenFlatBand";
import { AboutBand } from "@/components/AboutBand";
import { Scoreboard } from "@/components/Scoreboard";
import { ActivityCard } from "@/components/ActivityCard";
import { SectionHeader } from "@/components/SectionHeader";
import { HazardBar } from "@/components/HazardBar";
import { JsonLd } from "@/components/JsonLd";
import { activities } from "@/data/activities";
import { newsPosts } from "@/data/news";
import { galleryItems } from "@/data/history";
import { formatDateOnly, getNewsCategoryLabel, withBasePath, appPath } from "@/lib/utils";
import { buildPageMetadata, faqJsonLd, gamesEventJsonLd, HOME_SEO_TITLE } from "@/lib/seo";
import { PathVote } from "@/components/PathVote";
import { preload } from "react-dom";

export const metadata: Metadata = buildPageMetadata({
  title: HOME_SEO_TITLE,
  description:
    "竹梅賽（Chu Mei）清大 × 交大官方網站。查看 2026 總錦標、活動回顧與 Whoscall 拳擊機成績；不是梅竹賽。",
  path: "/",
  absoluteTitle: true,
});

const FEATURED_SLUGS = ["dinosaur-race", "alcohol-calculus", "two-school-rps"];

export default function HomePage() {
  preload(withBasePath("/images/gallery/hero-slide-1.avif"), {
    as: "image",
    type: "image/avif",
    fetchPriority: "high",
  });
  const featuredActivities = FEATURED_SLUGS.map((slug) =>
    activities.find((a) => a.slug === slug),
  ).filter((a): a is NonNullable<typeof a> => Boolean(a));
  const finishedIds = new Set(
    activities.filter((a) => a.status === "finished").map((a) => a.id),
  );
  // Only results stay relevant on the homepage once their activities are over.
  const currentNews = newsPosts
    .filter(
      (n) =>
        n.category === "result" ||
        !n.relatedActivityIds?.length ||
        n.relatedActivityIds.some((id) => !finishedIds.has(id)),
    )
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    );
  const featuredNews = currentNews.find((n) => n.pinned) ?? currentNews[0];
  const sideNews = currentNews
    .filter((n) => n.id !== featuredNews?.id)
    .slice(0, 2);

  return (
    <>
      <JsonLd data={[gamesEventJsonLd(), faqJsonLd()]} />
      <Hero />
      <LiveStatusStrip />
      <section
        id="championship"
        className="scroll-mt-24 bg-ink pb-(--space-section-mobile) pt-10 lg:pb-(--space-section-desktop) lg:pt-12"
      >
        <div className="container-main">
          <SectionHeader
            title="總錦標"
            highlight="錦標"
            subtitle="2026竹梅錦標對抗賽由交大以一分之差拿下"
            href="/scoreboard"
            actionLabel="完整比分"
            dark
          />
          <Scoreboard showBreakdown />
        </div>
      </section>

      <section id="news" className="section-space scroll-mt-24 bg-ink">
        <div className="container-main">
          <SectionHeader
            title="最新公告"
            highlight="公告"
            href="/news"
            actionLabel="全部消息"
            dark
          />
          <div className="grid gap-0.5 lg:grid-cols-[1.4fr_1fr]">
            {featuredNews && (
              <article className="bg-dark-gray p-6 text-chalk md:p-8">
                <HazardBar animated={false} />
                <p className="mt-4 font-mono-ui text-xs tracking-[0.12em] text-brand-yellow">
                  {getNewsCategoryLabel(featuredNews.category)}
                </p>
                <h3 className="display-title mt-3 text-3xl font-black md:text-4xl">
                  {featuredNews.title}
                </h3>
                <p className="mt-3 text-sm text-muted">{featuredNews.summary}</p>
                <p className="mt-4 font-mono-ui text-xs text-brand-yellow">
                  {formatDateOnly(featuredNews.publishedAt)}
                </p>
                <Link
                  href={appPath(`/news/${featuredNews.slug}`)}
                  className="btn-primary mt-6 inline-flex text-sm"
                >
                  查看公告
                </Link>
              </article>
            )}
            <div className="grid gap-0.5">
              {sideNews.map((post) => (
                <article key={post.id} className="bg-dark-gray p-5">
                  <p className="font-mono-ui text-[11px] tracking-[0.12em] text-brand-yellow">
                    {getNewsCategoryLabel(post.category)}
                  </p>
                  <h3 className="mt-2 text-xl font-black">{post.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{post.summary}</p>
                  <Link href={appPath(`/news/${post.slug}`)} className="text-link mt-4 inline-block">
                    閱讀 →
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <OpenFlatBand />

      <section
        id="path-vote"
        className="scroll-mt-24 bg-ink pt-(--space-section-mobile) text-chalk lg:pt-(--space-section-desktop)"
      >
        <PathVote />
      </section>

      <section id="featured" className="section-space scroll-mt-24 bg-ink">
        <div className="container-main">
          <SectionHeader
            title="知名活動"
            highlight="活動"
            subtitle="開季恐龍賽跑、酒精微積分、辦公椅、麻將、刷條碼、收官兩校憑拳與猜拳送機票。其餘場次見活動總覽。"
            href="/activities"
            actionLabel={`全部 ${activities.length} 項`}
            dark
          />

          <div className="flex flex-col gap-0.5">
            {featuredActivities.map((activity, i) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                reverse={i % 2 === 1}
                indexOverride={i + 1}
              />
            ))}
          </div>
        </div>
      </section>

      <KeepPlaying />

      <section id="gallery" className="section-space scroll-mt-24 bg-ink">
        <div className="container-main">
          <SectionHeader
            title="精選回顧"
            highlight="回顧"
            subtitle="站內精選照片。更多花絮見 Instagram。"
            href="/gallery"
            actionLabel="前往圖庫"
            dark
          />
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
            {galleryItems.slice(0, 10).map((item, i) => (
              <div
                key={item.id}
                className={`relative overflow-hidden ${(i === 0 || i === 5) ? "col-span-2 aspect-2/1" : "aspect-square"}`}
              >
                <div className="photo-frame absolute inset-0">
                  <img
                    src={withBasePath(item.imageUrl)}
                    alt={item.alt}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AboutBand />
    </>
  );
}
