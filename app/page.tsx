import { register } from "./actions";
import { getActiveEvent, formatEventTime } from "@/lib/events";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ ok?: string; error?: string }>;

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const { ok, error } = await searchParams;
  const event = await getActiveEvent();

  return (
    <>
      <h1>澄軒飲水機 說明會</h1>

      {/* 產品說明 */}
      <section className="card">
        <h2>產品介紹</h2>
        <img
          src="/product.jpg"
          alt="3M 全戶式軟水系統 VST150"
          style={{ width: "100%", maxWidth: 480, display: "block", margin: "0 auto 16px", borderRadius: 8 }}
        />
        <h3 style={{ margin: "0 0 8px" }}>3M 全戶式軟水系統（VST150）</h3>
        <p className="muted" style={{ marginTop: 0 }}>淨水系列 ＞ 全戶式淨水器系列</p>
        <ul>
          <li>採用離子交換技術，從進水端處理整棟用水的水質。</li>
          <li>主要功效：減少水垢累積，協助保護皮膚與頭髮。</li>
        </ul>
        <div style={{ position: "relative", paddingTop: "56.25%", margin: "16px 0" }}>
          <iframe
            src="https://www.youtube-nocookie.com/embed/15kdql3HryU"
            title="3M 全戶式軟水系統 VST150 產品介紹影片"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, borderRadius: 8 }}
          />
        </div>
        <p className="muted" style={{ margin: 0 }}>
          詳細規格與價格請洽現場人員或 3M 官方型錄。
        </p>
      </section>

      <section className="card">
        <h2>安裝指南</h2>
        <a href="/install-guide.jpg" target="_blank" rel="noopener">
          <img
            src="/install-guide.jpg"
            alt="3M 牌 VST 系列軟水機快速安裝指導"
            style={{ width: "100%", display: "block", borderRadius: 8 }}
          />
        </a>
        <p className="muted" style={{ marginBottom: 0 }}>點擊圖片可開啟大圖。</p>
      </section>

      {/* 活動與報名 */}
      {ok === "1" && <div className="notice ok">報名成功！我們已寄出確認信到您的信箱。</div>}
      {ok === "2" && (
        <div className="notice ok">報名成功！（確認信寄送失敗，請以現場公告為準）</div>
      )}
      {error && <div className="notice err">{error}</div>}

      {!event ? (
        <div className="card">
          <p className="muted">目前沒有開放報名的說明會，敬請期待。</p>
        </div>
      ) : (
        <>
          <section className="card">
            <h2>{event.title}</h2>
            <ul className="event-meta">
              <li>📅 時間：{formatEventTime(event.starts_at)}</li>
              <li>
                📍 地點：{event.location}
                {event.address && <span className="muted">（{event.address}）</span>}
              </li>
            </ul>
            {event.description && (
              <p style={{ whiteSpace: "pre-line", margin: 0 }}>{event.description}</p>
            )}
          </section>

          <section className="card">
            <h2>線上報名</h2>
            <form action={register} className="stack">
              <label>
                姓名 *
                <input name="name" required maxLength={50} autoComplete="name" />
              </label>
              <label>
                Email *
                <input name="email" type="email" required maxLength={254} autoComplete="email" />
              </label>
              <label>
                電話
                <input name="phone" type="tel" maxLength={20} autoComplete="tel" />
              </label>
              <div>
                <button type="submit">送出報名</button>
              </div>
            </form>
          </section>
        </>
      )}
    </>
  );
}
