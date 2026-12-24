import AdminNav from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { db, ensureSchema } from "@/lib/db";
import { getActiveEvent } from "@/lib/events";
import Link from "next/link";
import ConfirmButton from "@/components/ConfirmButton";
import { deleteRegistration, endEvent, saveEvent } from "../actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ msg?: string; error?: string }>;

function formatCreated(utc: string): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(utc.replace(" ", "T") + "Z"));
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin();
  const { msg, error } = await searchParams;
  const event = await getActiveEvent();

  let registrations: { id: number; name: string; email: string; phone: string | null; created_at: string }[] = [];
  if (event) {
    await ensureSchema();
    const r = await db().execute({
      sql: "SELECT id, name, email, phone, created_at FROM registrations WHERE event_id = ? ORDER BY id DESC",
      args: [event.id],
    });
    registrations = r.rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      phone: row.phone === null ? null : String(row.phone),
      created_at: String(row.created_at),
    }));
  }

  return (
    <>
      <AdminNav name={admin.name} />
      <h1>活動與報名</h1>
      {msg && <div className="notice ok">{msg}</div>}
      {error && <div className="notice err">{error}</div>}

      <section className="card">
        <h2>{event ? "目前活動" : "建立活動"}</h2>
        {!event && <p className="muted">目前沒有進行中的活動，首頁不會開放報名。</p>}
        {event && (
          <p className="muted">
            同一時間只會有一場進行中的活動。建立新活動會自動下架目前這場。
          </p>
        )}

        <form className="stack">
          <label>
            活動名稱 *
            <input name="title" required maxLength={100} defaultValue={event?.title ?? ""} />
          </label>
          <label>
            時間（台北時間）*
            <input name="starts_at" type="datetime-local" required defaultValue={event?.starts_at ?? ""} />
          </label>
          <label>
            地點名稱 *
            <input name="location" required maxLength={100} defaultValue={event?.location ?? ""} />
          </label>
          <label>
            詳細地址
            <input name="address" maxLength={200} defaultValue={event?.address ?? ""} />
          </label>
          <label>
            活動說明
            <textarea name="description" defaultValue={event?.description ?? ""} />
          </label>
          <div className="row">
            {event ? (
              <>
                <button type="submit" formAction={saveEvent} name="mode" value="update">
                  儲存修改
                </button>
                <button type="submit" formAction={saveEvent} name="mode" value="new" className="secondary">
                  改建新活動（下架目前活動）
                </button>
              </>
            ) : (
              <button type="submit" formAction={saveEvent} name="mode" value="new">
                發布活動並開放報名
              </button>
            )}
          </div>
        </form>

        {event && (
          <form action={endEvent} style={{ marginTop: 16 }}>
            <button type="submit" className="danger">結束活動（關閉報名）</button>
          </form>
        )}
      </section>

      {event && (
        <section className="card">
          <div className="row between" style={{ marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>報名名單（{registrations.length} 人）</h2>
            <a className="button secondary" href="/admin/registrations.csv">下載 CSV</a>
          </div>
          {registrations.length === 0 ? (
            <p className="muted">尚無報名。</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>姓名</th>
                    <th>Email</th>
                    <th>電話</th>
                    <th>報名時間</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.phone ?? ""}</td>
                      <td>{formatCreated(r.created_at)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <Link href={`/admin/registrations/${r.id}`}>編輯</Link>
                        <form action={deleteRegistration} style={{ display: "inline", marginLeft: 12 }}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmButton message={`確定要刪除 ${r.name} 的報名資料嗎？`} className="link">
                            <span style={{ color: "#c53030" }}>刪除</span>
                          </ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
