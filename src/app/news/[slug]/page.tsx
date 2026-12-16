import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { activities } from "@/data/activities";
import { newsPosts, getNewsBySlug } from "@/data/news";
import { siteConfig } from "@/data/site";
import {
  appPath,
  formatDate,
  formatEventTime,
  getNewsCategoryLabel,
} from "@/lib/utils";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  newsArticleJsonLd,
} from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return newsPosts.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsBySlug(slug);
  if (!post) return { title: "消息不存在", robots: { index: false } };

  return buildPageMetadata({
    title: `${post.title}｜${siteConfig.yearName}`,
    description: post.summary,
    path: `/news/${post.slug}`,
    image: post.coverImage,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt ?? post.publishedAt,
    absoluteTitle: true,
  });
}

export default async function NewsDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getNewsBySlug(slug);
  if (!post) notFound();

  const related = activities.filter((a) => post.relatedActivityIds?.includes(a.id));
  const event = related.length === 1 && related[0].venue.id !== "online" ? related[0] : null;
  const isOver =
    post.category !== "result" &&
    related.length > 0 &&
    related.every((a) => a.status === "finished");

  return (
    <article className="bg-ink section-space text-chalk">
      <JsonLd
        data={[
          newsArticleJsonLd({
            title: post.title,
            description: post.summary,
            path: `/news/${post.slug}`,
            publishedAt: post.publishedAt,
            updatedAt: post.updatedAt,
            image: post.coverImage,
          }),
          breadcrumbJsonLd([
            { name: "首頁", path: "/" },
            { name: "最新消息", path: "/news" },
            { name: post.title, path: `/news/${post.slug}` },
          ]),
        ]}
      />
      <div className="container-main max-w-3xl">
        <span className="bg-brand-yellow px-2 py-0.5 font-mono-ui text-[11px] font-semibold tracking-[0.08em] text-ink">
          {getNewsCategoryLabel(post.category)}
        </span>
        <h1 className="display-title mt-4 text-h1 font-black">
          {post.title}
        </h1>
        <time
          dateTime={post.publishedAt}
          className="mt-4 block text-sm text-muted"
        >
          發布：{formatDate(post.publishedAt)}
        </time>
        {post.updatedAt ? (
          <time dateTime={post.updatedAt} className="mt-1 block text-sm text-muted">
            更新：{formatDate(post.updatedAt)}
          </time>
        ) : null}
        {isOver ? (
          <p className="mt-6 border-l-4 border-brand-yellow bg-dark-gray px-4 py-3 text-base font-bold">
            這場活動已經結束，以下內容供回顧。
          </p>
        ) : null}
        {event ? (
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 bg-dark-gray p-5 text-base">
            <dt className="font-bold text-brand-yellow">時間</dt>
            <dd className="m-0">{formatEventTime(event.startAt, event.endAt)}</dd>
            <dt className="font-bold text-brand-yellow">地點</dt>
            <dd className="m-0">
              {event.venue.mapUrl ? (
                <a
                  href={event.venue.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-brand-yellow"
                >
                  {event.venue.name}
                </a>
              ) : (
                event.venue.name
              )}
            </dd>
          </dl>
        ) : null}
        <div
          className="prose-chumei mt-8 text-lg"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          {related.map((a) => (
            <Link
              key={a.id}
              href={appPath(`/activities/${a.slug}`)}
              className="btn-primary text-sm"
            >
              {related.length > 1 ? a.title : "查看活動頁"}
            </Link>
          ))}
          <Link href={appPath("/news")} className="btn-dark-outline text-sm">
            ← 返回消息列表
          </Link>
        </div>
      </div>
    </article>
  );
}
