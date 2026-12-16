# 竹梅賽官網 — 開發進度紀錄

> 更新日期：2026-08-15  
> 線上網址：https://corgihere.github.io/chumei/  
> Repo：https://github.com/CorgiHere/chumei  
> 產品規範：[`AGENT.md`](./AGENT.md)  
> 設計規格：[`DESIGN_SPEC.md`](./DESIGN_SPEC.md)

---

## 1. 開發框架

| 項目 | 說明 |
|------|------|
| 框架 | Next.js 16（App Router） |
| 語言 | TypeScript |
| UI | React 19 + Tailwind CSS 4 |
| 輸出 | Static Export（`output: "export"`） |
| 部署 | GitHub Pages（`/chumei`）＋ Cloudflare Pages（`chumei.org`） |
| 內容來源 | `src/data/*` 靜態資料（活動、消息、場地、歷屆、站台） |
| 內部連結 | `appPath()`（`trailingSlash: true`） |
| 路徑處理 | Pages 建置（`GITHUB_PAGES=true`）設 `basePath`／`assetPrefix`＝`/chumei`；見下方注意事項 |
| 字體 | Noto Sans TC、IBM Plex Mono、Oswald |
| 規範文件 | `AGENT.md`、`DESIGN_SPEC.md` |

### GitHub Pages `basePath` 注意事項（重要）

Pages 站點掛在 `https://…/chumei/`，路徑前綴由 Next 設定處理。**不要對 `next/link` 再手動加前綴。**

| 用途 | 做法 | 範例 |
|------|------|------|
| 頁面導覽（`Link`／`href`） | `appPath("/activities")`（結尾 `/`）；Next 再加 `basePath` | `appPath("/activities")` → `/chumei/activities/` |
| 靜態圖（`Image`／`<img>`） | 用 `withBasePath()`（`src/lib/utils.ts`） | `src={withBasePath("/images/…")}` → `/chumei/images/…` |

錯誤示範：`href={withBasePath("/activities")}` 會變成 `/chumei/chumei/activities/` → **404**。  
未加前綴的圖片 `src="/images/…"` 在 Pages 上會 404。本地 `npm run dev` 的 `NEXT_PUBLIC_BASE_PATH` 為空，兩種寫法在本機都正常。

### 目錄結構（重點）

```text
assets/                 # 設計原稿（不上線），見 assets/README.md
├─ partners/            # Whoscall logo／icon 原檔
└─ punchboard/          # 獎狀底圖、開扁標準字、像素 SVG
functions/              # Cloudflare Pages Functions（拳擊機／投票／站台開關）
public/images/
├─ activities/ gallery/ brand/ partners/ path-vote/ side/
└─ punchboard/          # 拳擊機正式切圖（含 diploma-bg）
scripts/
├─ build-cloudflare.mjs / generate-seo.mjs / strip-preconnect.mjs
└─ content/             # 一次性圖片／活動內容腳本
src/
├─ app/                 # 路由頁面（靜態產生）
│  ├─ page.tsx          # 首頁
│  ├─ punchboard/       # 即時榜 + admin
│  └─ activities/ schedule/ scoreboard/ news/ …
├─ components/
│  ├─ punchboard/       # Punchboard、後台、TEAM BATTLE HUD、機台框
│  └─ Header、Hero、ActivityCard、Scoreboard…
├─ data/                # activities / news / history / venues / site
├─ lib/                 # utils、seo、punchboard API、activity-filters
└─ types/
```

### 技術限制

- 無後端／CMS：內容改 `src/data` 後需重新 build 部署
- 活動圖已改為 Instagram 官方貼文實拍／宣傳圖（見下方對照）；無專屬貼文者改用官方遊戲畫面或相關活動圖
- Instagram 貼文無法直接嵌入；賽果與圖片以人工對齊 IG 後寫入 `src/data` / `public/images`
- 拳擊機榜：公開 GET 走 KV 單筆 JSON、邊緣快取 5 秒、前端 8–10 秒輪詢。後台每次進入都要 `PUNCHBOARD_ADMIN_SECRET`＋一次性驗證碼（寄到 `chu.mei.committee@gmail.com`，10 分鐘失效）；通過後工作階段 24 小時、HttpOnly／SameSite=Strict，舊的 14 天 HMAC cookie 作廢。全報名，成績必須先對上 KV `punchboard-v1-roster` 的 ID。聯絡方式只在後台，前三名可點開。前 10 名有變動時寄到 `chu.mei.committee+punchboard@gmail.com`（需 Pages Secret `RESEND_API_KEY`，或 `PUNCHBOARD_MAIL_WEBHOOK`）。KV `punchboard-v1-history` 另留最近 20 版。路徑 `/punchboard/`、`/punchboard/admin/`。報名表：`siteConfig.punchFormUrl`。
- 加入竹梅開關：KV `site-flags-v1`（封鎖條／按鈕旋轉／右下角按鈕／頁尾加入／關於頁圖示），公開 GET `/api/site-flags/`，管理頁 `/manage/`。與拳擊機後台同一組密碼，另需寄到籌委會信箱的驗證碼（獨立工作階段 24 小時，登出即失效）。預設全開。

---

## 2. 整體進度

| 模組 | 狀態 | 備註 |
|------|------|------|
| 專案骨架＋GitHub Pages | ✅ | Actions；`basePath` 見 §1 |
| 視覺（v7 黑黃＋校色） | ✅ | 圓角 0、清華紫／交通藍、黃輔色 |
| Header／Footer／卡片／賽程 | ✅ | 導覽含歷屆；賽程／加入在頁尾 |
| 首頁 | ✅ | 賽季後：總錦標 → 還能玩 → 三場代表 → 公告 → 圖庫；無重複賽果卡 |
| 活動／賽程／比分／消息 | ✅ | 功能＋視覺已套用 |
| 關於／圖庫／加入 | ✅ | 籌備團隊社群改圖示 |
| 真實照片 | ✅ | `public/images/activities`、`gallery`、`side` JPEG |
| Favicon | ✅ | 黃底 Chu Mei PNG；metadata 用絕對路徑（含 `/chumei`） |
| 清交／交清切換 | ✅ | Header；`localStorage`；說明文案 `data-keep-order` |
| SEO | ✅ | JSON-LD 全站；sitemap 完整 URL |
| 拳擊機即時榜 | ✅ | `/punchboard` 公開榜＋`/punchboard/admin`；KV `punchboard-v1` |
| CMS／自訂網域 | ❌ | 未做 |

**粗估：資訊架構與全站視覺已可上線。剩餘為 CMS、自訂網域、GSC 收錄。**

---

## 3. 內容現況（2026 竹梅賽）

> 已對齊 [@chumei2026](https://www.instagram.com/chumei2026/)，總錦標以 [4/22 公告](https://www.instagram.com/p/DXbxyXpEvby/) 為準。  
> **正式活動名稱與賽果不得擅自修改。**

### 計分項目（清大 3 ： 4 交大）

| 活動 | 結果 |
|------|------|
| 恐龍賽跑 | 清大 |
| 酒精微積分 | 交大 |
| 辦公椅錦標賽 | 清大 |
| 日本麻將推廣賽 | 交大 |
| 四人臺灣麻將 | 交大 |
| 刷條碼競速賽 | 交大 |
| 兩校憑拳 | 清大 |

### 命名原則

- 年度名稱：**2026 竹梅賽**（不用天干地支）
- 不虛構無資料歷屆
- 與梅竹賽無關

---

## 4. DESIGN_SPEC 實作紀錄

### Phase 1 — 品牌視覺骨架（已完成）

| 元件 | 重點 |
|------|------|
| Tokens | paper 底、硬陰影 7px、圓角 12/22/30、容器 1240px、section 間距 |
| Header | 黑底 sticky、黃圓 Logo、當前頁黃 Pill、手機全螢幕選單 |
| Footer | 頂部 Hazard、四欄（品牌／連結／參與／社群） |
| SectionHeader | 藍圓編號＋黃 eyebrow＋標題＋「查看全部」 |
| StatusBadge | 趣味文案＋正式狀態雙層；狀態色對齊規格 |
| ActivityCard | `featured`／`grid`／`list` 三種；線上活動 CTA 為「立即遊玩」 |
| HazardBar | 桌面 22px／手機較矮；限 Hero／重要公告／Footer |
| 活動圖像 | 已改用 @chumei2026 貼文圖（實拍／官方宣傳圖）；旮拉給木為遊戲畫面 |

### Phase 2 — 首頁重做（已完成）

依規格順序：

1. **Hero**：55／45 雙欄＋主視覺海報；賽季後主訊息為總錦標，不喊「下一場」
2. **Live Status Strip**：跑馬燈（賽果／旮拉給木／Linktree）
3. **Scoreboard**：總錦標表，連到完整結果
4. **還能繼續胡鬧**：旮拉給木＋周邊／非計分（不再與下方重複小徑 T 文案卡）
5. **三場代表**：恐龍賽跑、酒精微積分、兩校憑拳 → `/activities`
6. **最新公告**：公告板
7. **精選回顧**：站內圖庫入口（不再直接外連 IG）
8. **關於**：連到關於／歷屆／加入

### Phase 3–5

視覺已大致套到活動卡、賽程、比分、關於、圖庫。其餘：

- 賽程 ICS 深化、圖庫燈箱、篩選 URL
- 無障礙與 CWV 抽檢
- 自訂網域（利於搜尋站名，避免 Google 顯示 GitHub Pages documentation）

### 活動圖片來源（Instagram）

| 活動 | 來源貼文 |
|------|----------|
| 金剛大戰哥吉拉 | [DWOJcC1EtO5](https://www.instagram.com/p/DWOJcC1EtO5/) |
| 恐龍賽跑 | [DWggtf6kmv8](https://www.instagram.com/p/DWggtf6kmv8/) |
| 酒精微積分 | [DW0vItSjneJ](https://www.instagram.com/p/DW0vItSjneJ/) |
| 辦公椅錦標賽 | [DW-lvPikgxN](https://www.instagram.com/p/DW-lvPikgxN/) |
| 日本麻將推廣賽 | [DWVO9kcEjhl](https://www.instagram.com/p/DWVO9kcEjhl/) |
| 四人臺灣麻將 | [DWVv1V7Dv6v](https://www.instagram.com/p/DWVv1V7Dv6v/) |
| 刷條碼競速賽 | [DXOlu9akqto](https://www.instagram.com/p/DXOlu9akqto/) |
| 兩校憑拳 | [DXRiFuoErbl](https://www.instagram.com/p/DXRiFuoErbl/) |
| 期末週大尖叫 | [DY6p2fskiQ6](https://www.instagram.com/p/DY6p2fskiQ6/) |
| 條碼達人 | [DXdvNT9knSJ](https://www.instagram.com/p/DXdvNT9knSJ/) 影片截圖 |
| 攻略校長旮拉給木 | 官方遊戲畫面截圖（galgame-5c440.web.app） |

---

## 5. 代辦事項

### P0

- [x] IG 對齊賽果與總錦標
- [x] DESIGN_SPEC 共用元件＋首頁＋後續頁視覺
- [x] 替換活動 SVG 為 Instagram／官方遊戲圖
- [x] 條碼達人改用專屬宣傳影片截圖（DXdvNT9knSJ）
- [x] 修正 Pages 雙重 `basePath`（導覽 404）與圖片缺前綴
- [x] Favicon 絕對路徑、sitemap 完整 URL
- [x] 清交／交清切換、清大／交大校色
- [ ] 確認 Linktree／旮拉給木／小徑 T 連結
- [ ] Search Console 改送 `https://corgihere.github.io/chumei/sitemap.xml`

### P1

- [ ] 賽程 ICS、圖庫燈箱、篩選 URL sync
- [ ] 自訂網域（搜尋站名）

### P2

- [ ] CMS／Sheet 同步、分年頁

---

## 6. 常用指令

```bash
npm install
npm run dev      # http://localhost:3000（無 basePath）
npm run seo      # 產生 public/sitemap.xml、robots.txt
npm run build    # prebuild 會先跑 seo，輸出至 out/
npm run build:cloudflare   # 正式站建置（根路徑、chumei.org sitemap）
npm run deploy:cloudflare  # 本機建置 + wrangler pages deploy（需 wrangler login）

# 模擬 GitHub Pages 建置（驗證 /chumei 前綴）
set DEPLOY_TARGET=github
set GITHUB_PAGES=true
set GITHUB_REPOSITORY=CorgiHere/chumei
npm run build
```

Push `main` 後 Actions 會同時部署 GitHub Pages（`deploy.yml`）與 Cloudflare Pages（`deploy-cloudflare.yml`，需 Secrets）。

### SEO 注意

- 共用 helper：`src/lib/seo.ts`（canonical／OG／Twitter／JSON-LD）
- 靜態 export 用 `public/robots.txt`、`public/sitemap.xml`、`public/sitemap.txt`（`npm run seo`）
- GSC（Cloudflare）：`https://chumei.org/sitemap.xml`
- GSC（GitHub Pages）：`https://corgihere.github.io/chumei/sitemap.xml`（根路徑 `/sitemap.xml` 在 github.io 為 404）
- 全站 WebSite／Organization JSON-LD 在 `layout.tsx`；站名偏好「竹梅賽」
- `github.io` 子路徑搜尋結果可能仍顯示 GitHub Pages 站名，自訂網域較穩

---

## 7. 變更紀錄（摘要）

| 日期 | 內容 |
|------|------|
| 2026-10-14 | 11/17 拳擊機大賽即時榜／管理員後台（Pages Function＋KV） |
| 2026-08-06 | 初版全站＋Pages；IG 賽果對齊；總錦標交大 4：3 |
| 2026-08-06 | DESIGN_SPEC Phase 1–2；IG 主視覺；basePath／SEO |
| 2026-08-14 | v7 視覺、真實 JPEG、Hero 對齊、跑馬燈文案、Chu Mei favicon |
| 2026-08-15 | 清華紫／交通藍、清大勝標籤、清交／交清切換、導覽首頁、GSC sitemap 路徑、站名 schema |
| 2026-12-16 | 依 IG 新增 12/21 期末週大草坪大尖叫；開扁時間地點更正為清大野台 10:00–16:30；小徑 T 領取消息下架 |
| 2026-12-16 | 拳擊機公開榜與手機查詢不再回傳本名，查詢每 IP 15 分鐘 20 次；`upcoming` 活動過了 `endAt` 於重新建置時自動改為已結束 |
| 2026-12-16 | `/manage/` 改為密碼＋驗證碼並限制次數；校際對決改為各校男女組前 3 名加總；Next.js 升至 16.5.2 |
| 2026-12-16 | 重寫全部 12 篇公告；文章頁加入時間地點、更新時間、已結束提示與活動頁連結，並修正清單與小標樣式 |
| 2026-12-16 | 小徑投票改以每人紀錄（KV `voter-v3:`）重新計票，補回漏算票數；前端改 20 秒查詢、邊緣快取 10 秒、IP 紀錄 2 天到期；賽程頁固定台北時間；開扁與歷屆頁改為賽後文字 |
| 2026-12-16 | 小徑投票改用 Google 登入：每個帳號一票、投出不能改、不再記錄 IP。KV `voter-g1:` 只存帳號雜湊；舊票 `voter-v3:` 保留累計。登入設定在 `src/lib/google-auth.ts` |
| 2026-12-16 | Google 登入抽成共用：前端 `GoogleSignIn`、後端 `accountIdFor(活動名稱, credential)`（同一人在各活動代碼不同；有紀錄後活動名稱不可改）。新增 `/privacy/`。Google Cloud 專案 `chumei`，發布前需上線隱私權頁。線上活動成績尚未實作，分數須由後端驗證 |
| 2026-12-16 | 投過舊票的瀏覽器不再鎖住；用 Google 登入再投時，新票取代該瀏覽器的舊票（`voter-v3:` 標為 `replaced`），總數不重複 |
| 2026-12-16 | 小徑投票可改票：一個帳號一票，登入後以工作階段（KV `session-v1:path-vote:`，只存雜湊，180 天）免重登改票；每帳號每日寫入上限 10 次；可登出 |
| 2026-12-16 | 投票加速：重新計票移到背景並改批次讀取，寫入同時進行，點選後立即亮起 |
| 2026-12-17 | 小徑投票不再顯示「已投給⋯⋯，可以隨時改票」與送出中文字，只在改票過多、登入過期或送出失敗時提示 |
| 2026-12-17 | 小徑投票與登入工作階段改存 Cloudflare D1（資料庫 `chumei`，綁定 `CHUMEI_DB`，結構在 `migrations/`）：投票、取代舊票與總數在同一筆交易內更新，改票不再短暫多算；每帳號每日 10 次上限不變。KV 的 `voter-*`、`counts-v4`、`session-v1:path-vote:` 已停用，僅作備份 |
