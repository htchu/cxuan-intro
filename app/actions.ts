"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminCount, createAdmin, login, logout, requireAdmin } from "@/lib/auth";
import { db, ensureSchema } from "@/lib/db";
import { getActiveEvent, isValidStartsAt, formatEventTime } from "@/lib/events";
import { escapeHtml, sendMail } from "@/lib/mail";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function to(path: string, params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(qs ? `${path}?${qs}` : path);
}

// ---------- 民眾報名 ----------

export async function register(formData: FormData) {
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");

  if (!name || name.length > 50) to("/", { error: "請填寫姓名（50 字以內）" });
  if (!isEmail(email)) to("/", { error: "請填寫正確的 Email" });
  if (phone && !/^[0-9+\-#() ]{6,20}$/.test(phone)) to("/", { error: "電話格式不正確" });

  const event = await getActiveEvent();
  if (!event) to("/", { error: "目前沒有開放報名的說明會" });

  await ensureSchema();
  const existing = await db().execute({
    sql: "SELECT 1 FROM registrations WHERE event_id = ? AND email = ?",
    args: [event.id, email],
  });
  if (existing.rows.length > 0) to("/", { error: "此 Email 已經報名過了" });

  await db().execute({
    sql: "INSERT INTO registrations (event_id, name, email, phone) VALUES (?, ?, ?, ?)",
    args: [event.id, name, email, phone || null],
  });

  const when = formatEventTime(event.starts_at);
  const html = `
    <p>${escapeHtml(name)} 您好，</p>
    <p>感謝您報名 <strong>${escapeHtml(event.title)}</strong>，報名已完成。</p>
    <ul>
      <li>時間：${escapeHtml(when)}</li>
      <li>地點：${escapeHtml(event.location)}${event.address ? `（${escapeHtml(event.address)}）` : ""}</li>
    </ul>
    ${event.description ? `<p>${escapeHtml(event.description).replace(/\n/g, "<br>")}</p>` : ""}
    <p>澄軒飲水機 敬上</p>`;
  const mail = await sendMail(email, `【報名成功】${event.title}`, html);
  if (!mail.ok) console.error("寄送報名確認信失敗:", mail.error);

  to("/", { ok: mail.ok ? "1" : "2" });
}

// ---------- 管理者登入 / 建立第一位管理者 ----------

export async function setupAdmin(formData: FormData) {
  if ((await adminCount()) > 0) to("/admin/login", { error: "管理者已存在，請直接登入" });

  const email = str(formData, "email").toLowerCase();
  const name = str(formData, "name");
  const password = String(formData.get("password") ?? "");
  if (!isEmail(email)) to("/admin/login", { error: "請填寫正確的 Email" });
  if (!name) to("/admin/login", { error: "請填寫名稱" });
  if (password.length < 8) to("/admin/login", { error: "密碼至少 8 個字元" });

  await createAdmin(email, name, password);
  await login(email, password);
  redirect("/admin");
}

export async function loginAdmin(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ok = await login(email, password);
  if (!ok) to("/admin/login", { error: "Email 或密碼錯誤" });
  redirect("/admin");
}

export async function logoutAdmin() {
  await logout();
  redirect("/admin/login");
}

// ---------- 活動設定（同時間只會有一場進行中） ----------

export async function saveEvent(formData: FormData) {
  await requireAdmin();

  const mode = str(formData, "mode"); // "update" 修改目前活動 | "new" 建立新活動
  const title = str(formData, "title");
  const startsAt = str(formData, "starts_at");
  const location = str(formData, "location");
  const address = str(formData, "address");
  const description = String(formData.get("description") ?? "").trim();

  if (!title || title.length > 100) to("/admin", { error: "請填寫活動名稱" });
  if (!isValidStartsAt(startsAt)) to("/admin", { error: "請選擇正確的日期時間" });
  if (!location) to("/admin", { error: "請填寫地點" });

  await ensureSchema();
  const current = await getActiveEvent();
  const values = [title, startsAt, location, address || null, description || null];

  if (current && mode === "update") {
    await db().execute({
      sql: `UPDATE events SET title = ?, starts_at = ?, location = ?, address = ?, description = ?
            WHERE is_active = 1`,
      args: values,
    });
  } else {
    // 先把舊活動下架，再建立新活動，兩步放在同一個交易中
    await db().batch(
      [
        { sql: "UPDATE events SET is_active = 0 WHERE is_active = 1", args: [] },
        {
          sql: `INSERT INTO events (title, starts_at, location, address, description, is_active)
                VALUES (?, ?, ?, ?, ?, 1)`,
          args: values,
        },
      ],
      "write",
    );
  }

  revalidatePath("/");
  to("/admin", { msg: "活動設定已儲存" });
}

export async function endEvent() {
  await requireAdmin();
  await ensureSchema();
  await db().execute("UPDATE events SET is_active = 0 WHERE is_active = 1");
  revalidatePath("/");
  to("/admin", { msg: "活動已結束，首頁不再開放報名" });
}

// ---------- 報名資料（後台） ----------

export async function updateRegistration(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) to("/admin", { error: "無效的報名資料" });

  const back = `/admin/registrations/${id}`;
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");

  if (!name || name.length > 50) to(back, { error: "請填寫姓名（50 字以內）" });
  if (!isEmail(email)) to(back, { error: "請填寫正確的 Email" });
  if (phone && !/^[0-9+\-#() ]{6,20}$/.test(phone)) to(back, { error: "電話格式不正確" });

  await ensureSchema();
  const found = await db().execute({
    sql: "SELECT event_id FROM registrations WHERE id = ?",
    args: [id],
  });
  const row = found.rows[0];
  if (!row) to("/admin", { error: "找不到這筆報名資料" });

  const dup = await db().execute({
    sql: "SELECT 1 FROM registrations WHERE event_id = ? AND email = ? AND id != ?",
    args: [Number(row.event_id), email, id],
  });
  if (dup.rows.length > 0) to(back, { error: "此 Email 已有另一筆報名" });

  await db().execute({
    sql: "UPDATE registrations SET name = ?, email = ?, phone = ? WHERE id = ?",
    args: [name, email, phone || null, id],
  });
  revalidatePath("/admin");
  to("/admin", { msg: "報名資料已更新" });
}

export async function deleteRegistration(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) to("/admin", { error: "無效的報名資料" });

  await ensureSchema();
  await db().execute({ sql: "DELETE FROM registrations WHERE id = ?", args: [id] });
  revalidatePath("/admin");
  to("/admin", { msg: "已刪除報名資料" });
}

// ---------- 管理者帳號 ----------

export async function addAdmin(formData: FormData) {
  await requireAdmin();
  const email = str(formData, "email").toLowerCase();
  const name = str(formData, "name");
  const password = String(formData.get("password") ?? "");

  if (!isEmail(email)) to("/admin/admins", { error: "請填寫正確的 Email" });
  if (!name) to("/admin/admins", { error: "請填寫名稱" });
  if (password.length < 8) to("/admin/admins", { error: "密碼至少 8 個字元" });

  try {
    await createAdmin(email, name, password);
  } catch {
    to("/admin/admins", { error: "此 Email 已是管理者" });
  }
  to("/admin/admins", { msg: "已新增管理者" });
}

export async function deleteAdmin(formData: FormData) {
  const me = await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) to("/admin/admins", { error: "無效的管理者" });
  if (id === me.id) to("/admin/admins", { error: "不能刪除自己" });

  await ensureSchema();
  const total = await adminCount();
  if (total <= 1) to("/admin/admins", { error: "至少要保留一位管理者" });

  await db().execute({ sql: "DELETE FROM sessions WHERE admin_id = ?", args: [id] });
  await db().execute({ sql: "DELETE FROM admins WHERE id = ?", args: [id] });
  to("/admin/admins", { msg: "已刪除管理者" });
}
