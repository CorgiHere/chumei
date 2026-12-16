import Link from "next/link";
import { siteConfig } from "@/data/site";
import { withBasePath, appPath } from "@/lib/utils";

const items = [
  {
    tag: "獨立活動",
    title: "期末週大草坪大尖叫",
    body: "期末週的晚上，到大草坪一起尖叫。不計入總錦標，但參加的人很多。",
    meta: "12/21（一）23:50　清大大草坪",
    image: "/images/side/lawn-scream.avif",
    alt: "夜間草坪上聚集的人群，中間有大猩猩與恐龍充氣裝",
    href: "/activities/lawn-scream-december",
    internal: true,
  },
  {
    tag: "獎項",
    title: "卷酥獎",
    body: "勉勵成績最爛的同學。",
    meta: "日期待補",
    image: "/images/side/juan-su.avif",
    alt: "卷酥獎宣傳圖",
    href: siteConfig.instagramUrl,
    internal: false,
    pending: true,
  },
  {
    tag: "抽獎",
    title: "Sony WH-CH520",
    body: "轉發限動就可以抽。竹梅賽，舉辦最不廢話的抽獎。",
    meta: "日期待補",
    image: "/images/side/sony-draw.avif",
    alt: "耳機抽獎宣傳圖",
    href: siteConfig.instagramUrl,
    internal: false,
    pending: true,
  },
];

export function SideExtras() {
  return (
    <div className="grid gap-0.5 sm:grid-cols-3">
      {items.map((item) => {
        const media = (
          <div className="photo-frame mb-1 aspect-square">
            <img
              src={withBasePath(item.image)}
              alt={item.alt}
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
        );
        const body = (
          <>
            {media}
            <p className="font-mono-ui text-[11px] tracking-widest text-brand-yellow">
              {item.tag}
            </p>
            <h3 className="m-0 text-xl font-black">{item.title}</h3>
            <p className="m-0 text-sm text-muted">{item.body}</p>
            <p className="m-0 font-mono-ui text-[11px] tracking-[0.08em] text-brand-yellow">
              {item.meta}
            </p>
          </>
        );
        const className =
          "flex flex-col gap-2.5 bg-dark-gray p-6 text-chalk no-underline transition hover:bg-[#242424]";
        return item.internal ? (
          <Link key={item.title} href={appPath(item.href)} className={className}>
            {body}
          </Link>
        ) : (
          <a
            key={item.title}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={className}
          >
            {body}
          </a>
        );
      })}
    </div>
  );
}
