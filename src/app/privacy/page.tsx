import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { siteConfig } from "@/data/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "隱私權政策｜竹梅賽官方網站",
  description:
    "竹梅賽官網會收集哪些資料、用在哪裡、保存什麼，以及如何要求查詢、更正或刪除。包含 Google 登入、投票、線上活動與拳擊機成績查詢。",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="bg-ink section-space text-chalk">
      <div className="container-main max-w-3xl">
        <PageIntro title="隱私權政策" subtitle="更新日期：2026 年 12 月 16 日" />
        <div className="prose-chumei text-lg" data-keep-order>
          <p>
            本站（chumei.org）由竹梅籌備委員會營運。我們是清大與交大學生自發組成的團體，不隸屬於學校。這一頁說明網站會碰到你的哪些資料，以及怎麼使用。
          </p>

          <h2>Google 登入</h2>
          <p>
            小徑命名投票使用 Google 登入，確認一個帳號一票。之後需要分辨參加者的線上活動，也會使用同樣的方式。
          </p>
          <ul>
            <li>
              登入時，Google 會把你的帳號識別碼、姓名、信箱與大頭照等基本資料傳給本站。我們只使用帳號識別碼，其他資料不會儲存。
            </li>
            <li>我們保存的是由帳號識別碼轉換出來的代碼，以及你投的選項。代碼裡看不出你的姓名或信箱，而且每個活動的代碼都不同，不會把你在不同活動的紀錄串在一起。</li>
            <li>用 Google 登入投票時不會記錄你的 IP 位址，我們也無法讀取你的 Gmail、雲端硬碟或其他 Google 資料。</li>
            <li>這些資料不會用於廣告，也不會出售或提供給他人。</li>
          </ul>

          <h2>線上活動成績</h2>
          <p>
            線上活動如果需要保存成績，會記錄你的活動代碼、分數與達成時間。若有排行榜，只會公開你自己填寫的暱稱與成績，不會公開 Google 帳號的姓名或信箱。活動如果需要其他資料，會在你參加前另外說明。
          </p>

          <h2>拳擊機活動與成績查詢</h2>
          <ul>
            <li>
              報名「詐騙來電，Whoscall 開扁」時填寫的姓名、暱稱、學校、系所、組別與聯絡方式，用於現場登錄成績、聯絡得獎者與查詢成績。
            </li>
            <li>排行榜會公開上榜名稱（本名或暱稱，依選手選擇）、學校、系所、組別與分數，不會公開聯絡方式。</li>
            <li>
              用手機號碼查成績時，號碼只用來比對報名資料。為了防止有人大量查詢，系統會暫存你的 IP 位址 15 分鐘。
            </li>
          </ul>

          <h2>存在你瀏覽器裡的資料</h2>
          <p>
            網站會在你的瀏覽器記住「清交／交清」的顯示偏好、你投的選項，以及投票的登入狀態，讓你改票時不用重新登入。登入狀態最長保留 180 天，按投票頁的「登出」或清除瀏覽器的網站資料就會移除。本站沒有使用廣告或流量追蹤工具。
          </p>

          <h2>使用的外部服務</h2>
          <ul>
            <li>Cloudflare 與 GitHub：提供網站主機，Cloudflare 同時存放投票與成績資料。</li>
            <li>Google：提供登入與報名表單。</li>
          </ul>
          <p>這些服務可能依自己的政策處理連線紀錄。網站上的外部連結，則適用對方網站的政策。</p>

          <h2>查詢、更正或刪除你的資料</h2>
          <p>
            想知道我們有你的哪些資料，或想更正、刪除，請寄信到{" "}
            <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
            。投票紀錄只有代碼，我們無法直接從姓名或信箱找到你的那一票，請在信中說明，我們會協助處理。
          </p>
          <p>你也可以隨時到 Google 帳戶的「第三方應用程式和服務」移除竹梅賽的登入權限。</p>

          <h2>政策更新</h2>
          <p>內容如有調整，會更新在這一頁，並修改上方的更新日期。</p>
        </div>
      </div>
    </div>
  );
}
