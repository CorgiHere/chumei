"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { siteConfig } from "@/data/site";
import { withBasePath, appPath } from "@/lib/utils";
import { galleryItems } from "@/data/history";
import { HazardBar } from "./HazardBar";
import { useSchoolSides } from "./SchoolOrder";

const slides = galleryItems.slice(0, 5).map((item) => ({
  src: item.imageUrl,
  title: item.title,
  alt: item.alt,
}));

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export function Hero() {
  const [{ index, outgoing }, setSlide] = useState({
    index: 0,
    outgoing: null as number | null,
  });
  const total = slides.length || 1;
  const reduceMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion, () => true);
  const [paused, setPaused] = useState(false);
  const autoplay = !reduceMotion && !paused;

  const goTo = (next: number) => {
    setPaused(true);
    setSlide((current) =>
      next === current.index ? current : { index: next, outgoing: reduceMotion ? null : current.index },
    );
  };

  useEffect(() => {
    if (!autoplay || slides.length < 2) return;
    const id = window.setInterval(() => {
      setSlide((current) => ({
        index: (current.index + 1) % slides.length,
        outgoing: current.index,
      }));
    }, 5000);
    return () => window.clearInterval(id);
  }, [autoplay]);

  useEffect(() => {
    if (outgoing === null) return;
    const id = window.setTimeout(() => {
      setSlide((current) =>
        current.index === index && current.outgoing === outgoing
          ? { ...current, outgoing: null }
          : current,
      );
    }, 700);
    return () => window.clearTimeout(id);
  }, [index, outgoing]);

  const current = slides[index] ?? slides[0];
  const [leftSchool, rightSchool] = useSchoolSides("國立清華大學", "國立交通大學");
  const [leftShort, rightShort] = useSchoolSides("清大", "交大");
  const [leftScore, rightScore] = useSchoolSides(
    siteConfig.nthuScore,
    siteConfig.nycuScore,
  );
  const renderedIndexes =
    reduceMotion || outgoing === null || outgoing === index ? [index] : [outgoing, index];

  return (
    <section className="relative bg-ink text-chalk">
      <HazardBar />
      <div className="container-main grid items-center gap-8 py-12 lg:grid-cols-2 lg:items-stretch lg:gap-12 lg:py-14">
        <div className="flex flex-col justify-center">
          <p className="eyebrow" data-keep-order>
            {leftSchool} × {rightSchool}　／　{siteConfig.yearName}
          </p>
          <h1 className="display-title mb-5 text-[clamp(30px,4.5vw,66px)]">
            只要是清交人
            <br />
            就絕對不能
            <br />
            錯過的<span className="mark">竹梅賽</span>
          </h1>
          <p className="mb-8 max-w-[32em] text-[15px] text-muted">
            竹梅賽（Chu Mei）致力於在清交大搞一些蝦趴事，為無聊的新竹帶來最好玩的活動。不是梅竹賽。籌備恐龍賽跑、大草坪大尖叫、酒精微積分、辦公椅競速、刷條碼競速到猜拳送機票等。
          </p>
          <div className="mb-8 flex flex-wrap gap-3">
            <Link href={appPath("/scoreboard")} className="btn-primary">
              查看完整賽果
            </Link>
            <Link href={appPath("/activities")} className="btn-dark-outline">
              瀏覽全部活動
            </Link>
          </div>
          <div className="flex flex-wrap border-t border-white/15">
            <div className="mr-6 border-r border-white/15 pr-6 pt-3.5">
              <b className="font-num block text-[26px] leading-none font-bold">07</b>
              <span className="font-mono-ui text-[11px] tracking-[0.12em] text-muted">
                計分對抗
              </span>
            </div>
            <div className="mr-6 border-r border-white/15 pr-6 pt-3.5">
              <b className="font-num block text-[26px] leading-none font-bold" data-keep-order>
                {leftScore}：{rightScore}
              </b>
              <span
                className="font-mono-ui text-[11px] tracking-[0.12em] text-muted"
                data-keep-order
              >
                {leftShort}／{rightShort}
              </span>
            </div>
            <div className="pt-3.5">
              <b className="font-num block text-[26px] leading-none font-bold">
                學生自辦
              </b>
              <span className="font-mono-ui text-[11px] tracking-[0.12em] text-muted">
                非學校組織
              </span>
            </div>
          </div>
        </div>

        <div className="relative aspect-4/3 overflow-hidden bg-ink lg:aspect-auto lg:min-h-0">
          {renderedIndexes.map((i) => {
            const slide = slides[i];
            if (!slide) return null;
            const isCurrent = i === index;
            const isLcp = i === 0 && isCurrent;
            return (
              <div
                key={slide.src}
                className={`absolute inset-0 bg-[#F2F0EA] p-2 shadow-[0_14px_34px_-18px_rgba(0,0,0,.9)] transition-opacity duration-700 motion-reduce:transition-none ${
                  isCurrent ? "opacity-100" : "opacity-0"
                }`}
                aria-hidden={!isCurrent}
              >
                <div className="relative h-full w-full">
                  <img
                    src={withBasePath(slide.src)}
                    alt={slide.alt}
                    className="h-full w-full object-cover"
                    width={960}
                    height={720}
                    fetchPriority={isLcp ? "high" : "low"}
                    decoding={isLcp ? "sync" : "async"}
                    loading={isLcp ? "eager" : "lazy"}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />
                </div>
              </div>
            );
          })}
          {current && (
            <div className="absolute bottom-15 left-4 z-10 flex max-w-[calc(100%-32px)] flex-wrap items-baseline gap-3 lg:left-5">
              <span key={current.src} className="text-[19px] font-black leading-tight">{current.title}</span>
            </div>
          )}
          {slides.length > 1 && (
            <>
              <div className="absolute right-4 top-4 z-10 flex gap-1 lg:right-5 lg:top-5">
                {!reduceMotion && (
                  <button
                    type="button"
                    data-keep-order
                    className="min-h-11 border-2 border-brand-yellow bg-ink/90 px-3 text-sm font-bold text-brand-yellow hover:bg-brand-yellow hover:text-ink"
                    onClick={() => setPaused(!paused)}
                  >
                    {paused ? "播放輪播" : "暫停輪播"}
                  </button>
                )}
                <button
                  type="button"
                  className="h-11 w-11 border-2 border-brand-yellow bg-ink/90 font-mono-ui text-[15px] text-brand-yellow hover:bg-brand-yellow hover:text-ink"
                  onClick={() => goTo((index - 1 + total) % total)}
                  aria-label="上一張"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="h-11 w-11 border-2 border-brand-yellow bg-ink/90 font-mono-ui text-[15px] text-brand-yellow hover:bg-brand-yellow hover:text-ink"
                  onClick={() => goTo((index + 1) % total)}
                  aria-label="下一張"
                >
                  ›
                </button>
              </div>
              <div
                className="absolute bottom-2 left-4 z-10 flex lg:left-5"
                role="group"
                aria-label="選擇輪播圖片"
              >
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`第 ${i + 1} 張`}
                    aria-pressed={i === index}
                    className="grid h-11 w-11 place-items-center"
                    onClick={() => goTo(i)}
                  >
                    <span aria-hidden="true" className={`h-1 w-7 ${
                      i === index ? "bg-brand-yellow" : "bg-chalk"
                    }`} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
