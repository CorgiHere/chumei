import type { Metadata } from "next";
import { preload } from "react-dom";
import { Punchboard } from "@/components/punchboard/Punchboard";
import { JsonLd } from "@/components/JsonLd";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  eventJsonLd,
} from "@/lib/seo";
import { PUNCHBOARD_DEFAULT_NAME } from "@/lib/punchboard";
import { withBasePath } from "@/lib/utils";

const description =
  "2026 竹梅賽「詐騙來電，Whoscall 開扁」賽事成績。查看 11 月 17 日清大、交大拳擊機排行榜，或輸入手機號碼查詢個人成績。";

export const metadata: Metadata = buildPageMetadata({
  title: "拳擊機成績｜Whoscall 開扁 11/17",
  description,
  path: "/punchboard",
  image: "/images/punchboard/event-title.png",
});

export default function PunchboardPage() {
  preload(withBasePath("/images/punchboard/event-title.webp"), {
    as: "image",
    type: "image/webp",
    fetchPriority: "high",
  });
  return (
    <div className="bg-ink pb-10 text-white">
      <JsonLd
        data={[
          eventJsonLd({
            name: PUNCHBOARD_DEFAULT_NAME,
            description,
            startDate: "2026-11-17T10:00:00+08:00",
            endDate: "2026-11-17T16:30:00+08:00",
            path: "/punchboard",
            image: "/images/punchboard/event-title.png",
            locationName: "清華大學野台",
            status: "finished",
            sameAs: ["/activities/punchboard"],
          }),
          breadcrumbJsonLd([
            { name: "首頁", path: "/" },
            { name: PUNCHBOARD_DEFAULT_NAME, path: "/punchboard" },
          ]),
        ]}
      />
      <Punchboard />
    </div>
  );
}
