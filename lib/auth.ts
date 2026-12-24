import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, ensureSchema } from "./db";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const COOKIE = "admin_session";
const SESSION_DAYS = 7;

export type Admin = { id: number; email: string; name: string };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(expected, actual);
}

export async function adminCount(): Promise<number> {
  await ensureSchema();
  const r = await db().execute("SELECT COUNT(*) AS n FROM admins");
  return Number(r.rows[0].n);
}

export async function createAdmin(email: string, name: string, password: string) {
  await ensureSchema();
  await db().execute({
    sql: "INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)",
    args: [email, name, await hashPassword(password)],
  });
}

// 登入成功回傳 true 並寫入 session cookie（只能在 Server Action / Route Handler 呼叫）
export async function login(email: string, password: string): Promise<boolean> {
  await ensureSchema();
  const r = await db().execute({
    sql: "SELECT id, password_hash FROM admins WHERE email = ?",
    args: [email],
  });
  const row = r.rows[0];
  if (!row || !(await verifyPassword(password, String(row.password_hash)))) return false;

  const token = randomBytes(32).toString("hex");
  await db().execute({
    sql: "INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)",
    args: [token, Number(row.id), Date.now() + SESSION_DAYS * 86_400_000],
  });
  (await cookies()).set(COOKIE, token, cookieOptions(SESSION_DAYS * 86_400));
  return true;
}

export async function logout(): Promise<void> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) {
    await ensureSchema();
    await db().execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [token] });
  }
  (await cookies()).delete(COOKIE);
}

export async function currentAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const r = await db().execute({
    sql: `SELECT a.id, a.email, a.name FROM sessions s
          JOIN admins a ON a.id = s.admin_id
          WHERE s.token = ? AND s.expires_at > ?`,
    args: [token, Date.now()],
  });
  const row = r.rows[0];
  return row ? { id: Number(row.id), email: String(row.email), name: String(row.name) } : null;
}

// 後台頁面使用：未登入就導向登入頁
export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: !!process.env.VERCEL,
    path: "/",
    maxAge,
  };
}
