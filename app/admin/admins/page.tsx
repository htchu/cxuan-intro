import AdminNav from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { db, ensureSchema } from "@/lib/db";
import { addAdmin, deleteAdmin } from "../../actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ msg?: string; error?: string }>;

export default async function AdminsPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireAdmin();
  const { msg, error } = await searchParams;

  await ensureSchema();
  const r = await db().execute("SELECT id, email, name, created_at FROM admins ORDER BY id");

  return (
    <>
      <AdminNav name={me.name} />
      <h1>管理者帳號</h1>
      {msg && <div className="notice ok">{msg}</div>}
      {error && <div className="notice err">{error}</div>}

      <section className="card">
        <h2>目前的管理者</h2>
        <table>
          <thead>
            <tr>
              <th>名稱</th>
              <th>Email</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {r.rows.map((row) => {
              const id = Number(row.id);
              return (
                <tr key={id}>
                  <td>
                    {String(row.name)}
                    {id === me.id && <span className="muted">（您）</span>}
                  </td>
                  <td>{String(row.email)}</td>
                  <td>
                    {id !== me.id && (
                      <form action={deleteAdmin}>
                        <input type="hidden" name="id" value={id} />
                        <button type="submit" className="link" style={{ color: "#c53030" }}>
                          刪除
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>新增管理者</h2>
        <form action={addAdmin} className="stack">
          <label>
            名稱 *
            <input name="name" required maxLength={50} />
          </label>
          <label>
            Email *
            <input name="email" type="email" required maxLength={254} />
          </label>
          <label>
            初始密碼 * （至少 8 個字元）
            <input name="password" type="password" required minLength={8} autoComplete="new-password" />
          </label>
          <div>
            <button type="submit">新增</button>
          </div>
        </form>
      </section>
    </>
  );
}
