import Link from "next/link";
import { logoutAdmin } from "@/app/actions";

export default function AdminNav({ name }: { name: string }) {
  return (
    <nav className="admin-nav">
      <Link href="/admin">活動與報名</Link>
      <Link href="/admin/admins">管理者</Link>
      <Link href="/">前台首頁</Link>
      <form action={logoutAdmin}>
        <span className="muted" style={{ marginRight: 8 }}>{name}</span>
        <button type="submit" className="secondary">登出</button>
      </form>
    </nav>
  );
}
