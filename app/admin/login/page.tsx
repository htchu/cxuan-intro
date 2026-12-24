import { redirect } from "next/navigation";
import { adminCount, currentAdmin } from "@/lib/auth";
import { loginAdmin, setupAdmin } from "../../actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ error?: string }>;

export default async function AdminLoginPage({ searchParams }: { searchParams: SearchParams }) {
  if (await currentAdmin()) redirect("/admin");

  const { error } = await searchParams;
  const count = await adminCount();

  return (
    <>
      <h1>{count === 0 ? "建立第一位管理者" : "管理者登入"}</h1>
      {error && <div className="notice err">{error}</div>}

      <section className="card">
        {count === 0 ? (
          <>
            <p className="muted">系統尚無管理者，請建立第一個帳號。</p>
            <form action={setupAdmin} className="stack">
              <label>
                名稱 *
                <input name="name" required maxLength={50} />
              </label>
              <label>
                Email *
                <input name="email" type="email" required maxLength={254} autoComplete="username" />
              </label>
              <label>
                密碼 * （至少 8 個字元）
                <input name="password" type="password" required minLength={8} autoComplete="new-password" />
              </label>
              <div>
                <button type="submit">建立並登入</button>
              </div>
            </form>
          </>
        ) : (
          <form action={loginAdmin} className="stack">
            <label>
              Email
              <input name="email" type="email" required autoComplete="username" />
            </label>
            <label>
              密碼
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
            <div>
              <button type="submit">登入</button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
