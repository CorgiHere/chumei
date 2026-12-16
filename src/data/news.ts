import type { NewsPost } from "@/types";
import { siteConfig } from "./site";

/** 2026-12-16 全部文章重寫：事實依 Instagram 公告與 activities.ts，時間地點由文章頁自動帶入。 */
const REWRITTEN_AT = "2026-12-16T14:58:00+08:00";

export const newsPosts: NewsPost[] = [
  {
    id: "news-13",
    slug: "lawn-scream-december",
    title: "期末週大草坪大尖叫：12/21 深夜，清大大草坪見",
    summary:
      "書讀不完，先來叫一聲。12/21（一）23:50 清大大草坪集合，23:59 準時一起尖叫。",
    category: "important",
    publishedAt: "2026-12-14T12:42:00+08:00",
    updatedAt: REWRITTEN_AT,
    pinned: true,
    relatedActivityIds: ["act-13"],
    content: `<p>期末週壓力很大嗎？書可以等一下再讀，先來大草坪把這學期的怨氣一次喊完。</p>
<p>12 月 21 日（一）深夜，竹梅籌備委員會邀請清大、交大同學到清大大草坪，在 <strong>23:59 準時一起大尖叫</strong>。</p>
<h2>當晚流程</h2>
<ul>
<li><strong>23:50</strong>　大草坪集合</li>
<li><strong>23:59</strong>　全場一起尖叫</li>
<li><strong>00:10</strong>　活動結束，回去繼續卷</li>
</ul>
<h2>現場有什麼</h2>
<ul>
<li>現場發放休學單，帶回去放桌上，提醒自己還有退路。</li>
<li>可能有能量飲料，尖叫完可以拿一瓶回去繼續讀。數量與有無以現場為準。</li>
</ul>
<p>時間或地點如有異動，會公布在 <a href="${siteConfig.instagramUrl}">Instagram @chumei2026</a>。本次活動原始公告請見 <a href="https://www.instagram.com/p/Dg6nqIsSxGj/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-12",
    slug: "whoscall-openflat-registration",
    title: "詐騙來電，Whoscall 開扁：清大野台拳擊機對決",
    summary:
      "竹梅賽與 Whoscall 合作的拳擊機挑戰已於 11/17 結束，排行榜與個人成績可在官網查詢。",
    category: "partner",
    publishedAt: "2026-11-05T00:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-12"],
    content: `<p>接到詐騙電話很火大？竹梅賽與 <strong>Whoscall</strong> 合作，11 月 17 日（二）在清大野台擺出拳擊機，讓清大、交大同學把這股氣一拳打回去。</p>
<h2>查成績</h2>
<p>到<a href="https://chumei.org/punchboard/">拳擊機成績頁</a>可以看男生組、女生組排行榜與校際總分對決，也可以輸入報名時填寫的手機號碼查詢個人成績。</p>
<h2>比賽方式</h2>
<ul>
<li>參賽者上午、下午各打一拳，取最高分。</li>
<li>男生組與女生組分開排名。</li>
<li>校際對決取兩校男女組各前 3 名的分數加總。</li>
</ul>
<h2>獎品</h2>
<p>男女組各取前三名：第一名電動滑板車，第二名 Sony 降噪耳機，第三名樂維根高蛋白。</p>
<p>完整規則請見<a href="https://chumei.org/activities/punchboard/">活動頁</a>。還沒裝 Whoscall 的人，可以從<a href="${siteConfig.whoscallDownloadUrl}">官方連結下載</a>，下次詐騙來電先擋掉再說。</p>`,
  },
  {
    id: "news-01",
    slug: "championship-announcement",
    title: "總錦標公告：交大 4：3 拿下 2026 竹梅賽",
    summary:
      "兩個星期、七場對決，2026 竹梅賽由交大以一分之差奪下總錦標，校狗「牛排」代表領獎。",
    category: "important",
    publishedAt: "2026-04-22T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    pinned: true,
    content: `<p>兩個星期的大亂鬥結束。七場計分賽打到最後，<strong>2026 竹梅賽由交大以 4：3 奪下總錦標</strong>，兩校只差一分。</p>
<h2>七場勝負</h2>
<ul>
<li>恐龍賽跑：清大勝</li>
<li>酒精微積分：交大勝</li>
<li>辦公椅錦標賽：清大勝</li>
<li>日本麻將推廣賽：交大勝</li>
<li>四人臺灣麻將：交大勝</li>
<li>刷條碼競速賽：交大勝</li>
<li>兩校憑拳：清大勝</li>
</ul>
<h2>領獎的是一隻狗</h2>
<p>這次由交大校狗<strong>牛排</strong>代表領獎。竹梅籌備委員會也捐贈狗食一包、牛肉凍乾及小饅頭給清大懷生社，愛狗不分校。</p>
<p>謝謝每一位來比賽、來圍觀、來亂的人。各場詳細結果請見<a href="https://chumei.org/scoreboard/">比分與結果</a>，原始公告請見 <a href="https://www.instagram.com/p/DXbxyXpEvby/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-02",
    slug: "rps-results",
    title: "兩校憑拳結果：清大林沛函奪冠，東京機票送出",
    summary:
      "正賽最後一個錦標歸清大，前四強全是清大選手，拳王林沛函帶走東京機票。",
    category: "result",
    publishedAt: "2026-04-18T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-08"],
    content: `<p>報名費 20 元，獎品是東京機票。正賽最後一個項目「兩校憑拳」4 月 17 日在清交／交清小徑開打，<strong>清大拿下校際勝利</strong>，上榜的四位選手也全部來自清大。</p>
<h2>比賽結果</h2>
<ul>
<li><strong>第一名</strong>　林沛函（清大理學院學士班）</li>
<li><strong>第二名</strong>　沈博暘（清大電機系）</li>
<li><strong>第三名</strong>　凌沛瀅（清大科管）、洪維晨（清大工科系）</li>
</ul>
<p>拳王林沛函獲得日本東京機票。隨著機票送出，七場計分賽全部結束，總錦標結果請見<a href="https://chumei.org/news/championship-announcement/">總錦標公告</a>。</p>
<p>原始公告請見 <a href="https://www.instagram.com/p/DXRiFuoErbl/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-03",
    slug: "barcode-results",
    title: "刷條碼競速賽結果：交大傅靖閎成為交清條碼王",
    summary: "〇〇系畢業，刷條碼預備。交大運管系傅靖閎刷贏全場，為交大拿下一分。",
    category: "result",
    publishedAt: "2026-04-17T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-07"],
    content: `<p>「〇〇系畢業，刷條碼預備！」4 月 14 日晚上，兩校的刷條碼高手齊聚交大二餐一樓，比誰最適合去超商上班。</p>
<h2>比賽結果</h2>
<p><strong>第一名：傅靖閎（交大運管系）</strong></p>
<p>傅靖閎奪下「交清條碼王」稱號，也為交大在總錦標添上一分。冠軍獎品是八小時基本時薪，共新台幣 1,568 元，還沒去超商上班就先領到一天薪水。</p>
<p>謝謝所有來刷的同學。原始公告請見 <a href="https://www.instagram.com/p/DXOlu9akqto/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-04",
    slug: "office-chair-results",
    title: "辦公椅錦標賽結果：清大沈昊呈奪冠，近萬元辦公椅到手",
    summary: "清大包辦前兩名，總錦標來到清大 2：1 交大。",
    category: "result",
    publishedAt: "2026-04-11T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-04"],
    content: `<p>坐著也能為校爭光。4 月 10 日晚上，兩校的辦公椅賽車手在清大實齋講堂競速，最後<strong>由清大包辦前兩名</strong>。</p>
<h2>比賽結果</h2>
<ul>
<li><strong>第一名</strong>　沈昊呈（清大動機系）</li>
<li><strong>第二名</strong>　蘇柏瑋（清大教科系）</li>
</ul>
<p>冠軍沈昊呈把近萬元的高級辦公椅帶回家，前六名選手另外獲得小徑 T 一件。</p>
<p>這場比完，總錦標比數為清大 2：1 交大。原始公告請見 <a href="https://www.instagram.com/p/DW-lvPikgxN/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-05",
    slug: "alcohol-calculus-results",
    title: "酒精微積分結果：交大「書驚館之家」奪冠",
    summary: "四十組隊伍激烈廝殺，交大拿下冠軍，總錦標追成 1：1 平手。",
    category: "result",
    publishedAt: "2026-04-07T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-03"],
    content: `<p>清醒的時候都不一定會寫，喝了之後呢？4 月 6 日晚上，四十組隊伍在交大綜合一館 B102 正面對決，<strong>冠軍由交大拿下</strong>。</p>
<h2>比賽結果</h2>
<ul>
<li><strong>第一名</strong>　書驚館之家（交大電機系、工工系）</li>
<li><strong>第二名</strong>　會員制酒吧（交大土木、機械、電機系）</li>
<li><strong>第三名</strong>　明天微積分期中考我們在這裡（陽明藥學系）</li>
<li><strong>第四名</strong>　許富翔好醜（清大數學系）</li>
</ul>
<p>交大追回一分，總錦標比數來到清大 1：1 交大。原始公告請見 <a href="https://www.instagram.com/p/DW0vItSjneJ/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-06",
    slug: "dinosaur-race-results",
    title: "恐龍賽跑結果：清大包辦前三名，搶下首勝",
    summary: "穿恐龍裝、騎毛毛蟲跑完全程。計分賽第一場由清大拿下。",
    category: "result",
    publishedAt: "2026-03-30T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-02"],
    content: `<p>3 月 29 日下午，清大操場出現一群穿著恐龍裝、騎著毛毛蟲狂奔的大學生。三人一組，2026 竹梅賽第一場計分賽就這樣開跑，<strong>前三名全部由清大拿下</strong>。</p>
<h2>比賽結果</h2>
<ul>
<li><strong>第一名</strong>　賴彥錞的黑色牛奶棒（清大）</li>
<li><strong>第二名</strong>　Champiyan（清大）</li>
<li><strong>第三名</strong>　老恐龍曬太陽（清大）</li>
</ul>
<p>三組毛毛蟲龍騎士獲頒「毛龍龍獎狀」，清大也在總錦標先馳得點。謝謝所有陪我們一起當恐龍的人。</p>
<p>原始公告請見 <a href="https://www.instagram.com/p/DWggtf6kmv8/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-07",
    slug: "barcode-taiko-postseason",
    title: "季後賽第一彈：條碼達人，5/11 清大野台免費玩",
    summary: "把刷條碼玩成太鼓達人。5/11（一）中午，清大野台，免報名費。",
    category: "important",
    publishedAt: "2026-05-08T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-10"],
    content: `<p>正賽比完了，條碼還沒刷完。竹梅季後賽第一彈「<strong>條碼達人</strong>」把刷條碼和太鼓達人湊在一起：看準節奏，拿起掃描器，刷下去。</p>
<h2>怎麼參加</h2>
<ul>
<li>5 月 11 日（一）11:00–13:00，直接到清大野台。</li>
<li>免報名費，清大、交大同學都歡迎。</li>
<li>這場是季後賽，不計入總錦標，放心來玩。</li>
</ul>
<p>想先看看玩起來是什麼樣子，可以看<a href="https://www.instagram.com/p/DXdvNT9knSJ/">宣傳影片</a>。</p>`,
  },
  {
    id: "news-09",
    slug: "galaga-president-live",
    title: "攻略校長旮拉給木：線上開放中，打開瀏覽器就能玩",
    summary: "竹梅賽年度鉅獻。免下載、免報名，隨時可以開始攻略校長。",
    category: "important",
    publishedAt: "2026-04-01T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-09"],
    pinned: true,
    content: `<p>好啊，我沒差啊，你繼續找理由，去玩旮拉給木啊。</p>
<p>竹梅賽年度鉅獻「<strong>攻略校長旮拉給木</strong>」持續開放。這是竹梅賽的線上遊戲，不用報到、不用報名費，也不計入總錦標，純粹給你一個不讀書的理由。</p>
<h2>怎麼玩</h2>
<ul>
<li>打開<a href="${siteConfig.galagaUrl}">遊戲頁面</a>就能開始。</li>
<li>建議使用電腦或平板，畫面比較完整。</li>
</ul>`,
  },
  {
    id: "news-10",
    slug: "lawn-scream",
    title: "期末週大草坪大尖叫：6/1 深夜，清大大草坪見",
    summary: "期末週壓力很大嗎？6/1（一）23:59，到清大大草坪一起叫出來。",
    category: "important",
    publishedAt: "2026-05-29T12:00:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-11"],
    content: `<p>期末週壓力很大嗎？與其在宿舍悶著，不如到大草坪一起叫出來。6 月 1 日（一）<strong>23:59</strong>，清大大草坪，不見不散。</p>
<h2>現場有什麼</h2>
<ul>
<li>現場發放休學單，竹委會先幫你簽下去。</li>
<li>可能有能量飲料，尖叫完拿回去繼續卷。</li>
<li>追蹤竹梅賽 Instagram，就有機會抽電動滑板車。</li>
</ul>
<p>原始公告請見 <a href="https://www.instagram.com/p/DY6p2fskiQ6/">Instagram 貼文</a>。</p>`,
  },
  {
    id: "news-11",
    slug: "mahjong-results",
    title: "麻將雙賽結果：日麻、臺麻都由交大拿下",
    summary: "4/11 日本麻將推廣賽與 4/12 四人臺灣麻將，交大連贏兩場，總錦標再添兩分。",
    category: "result",
    publishedAt: "2026-04-22T12:30:00+08:00",
    updatedAt: REWRITTEN_AT,
    relatedActivityIds: ["act-05", "act-06"],
    content: `<p>連續兩天、兩種麻將，同一個贏家。隨著總錦標公告，兩場麻將賽的校際勝負也正式公布：<strong>都由交大獲勝</strong>。</p>
<h2>比賽結果</h2>
<ul>
<li><strong>日本麻將推廣賽</strong>（4 月 11 日）：交大勝</li>
<li><strong>四人臺灣麻將</strong>（4 月 12 日）：交大勝</li>
</ul>
<p>兩場都在清大蒙民偉樓舉行，也都計入總錦標，為交大添上兩分。日本麻將推廣賽由竹梅籌備委員會與日本麻將研究社合作舉辦。</p>
<p>七場計分賽的完整勝負請見<a href="https://chumei.org/news/championship-announcement/">總錦標公告</a>，原始公告請見 <a href="https://www.instagram.com/p/DXbxyXpEvby/">Instagram 貼文</a>。</p>`,
  },
];

export function getNewsBySlug(slug: string): NewsPost | undefined {
  return newsPosts.find((n) => n.slug === slug);
}
