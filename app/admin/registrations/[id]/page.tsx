import Link from "next/link";
import { notFound } from "next/navigation";
import AdminNav from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { db, ensureSchema } from "@/lib/db";
import { updateRegistration } from "../../../actions";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ error?: string }>;

export default async function EditRegistrationPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const admin = await requireAdmin();
  const { id: idParam } = await params;
  const { error } = await searchParams;

  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  await ensureSchema();
  const r = await db().execute({
    sql: "SELECT name, email, phone FROM registrations WHERE id = ?",
    args: [id],
  });
  const row = r.rows[0];
  if (!row) notFound();

  return (
    <>
      <AdminNav name={admin.name} />
      <h1>編輯報名資料</h1>
      {error && <div className="notice err">{error}</div>}

      <section className="card">
        <form action={updateRegistration} className="stack">
          <input type="hidden" name="id" value={id} />
          <label>
            姓名 *
            <input name="name" required maxLength={50} defaultValue={String(row.name)} />
          </label>
          <label>
            Email *
            <input name="email" type="email" required maxLength={254} defaultValue={String(row.email)} />
          </label>
          <label>
            電話
            <input name="phone" type="tel" maxLength={20} defaultValue={row.phone === null ? "" : String(row.phone)} />
          </label>
          <div className="row">
            <button type="submit">儲存</button>
            <Link className="button secondary" href="/admin">返回名單</Link>
          </div>
        </form>
      </section>
    </>
  );
}
