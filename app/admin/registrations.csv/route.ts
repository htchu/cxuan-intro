import { requireAdmin } from "@/lib/auth";
import { db, ensureSchema } from "@/lib/db";
import { getActiveEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

// 避免試算表把儲存格當成公式執行
function cell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return new Response("未登入", { status: 401 });
  }

  const event = await getActiveEvent();
  if (!event) return new Response("目前沒有進行中的活動", { status: 404 });

  await ensureSchema();
  const r = await db().execute({
    sql: "SELECT name, email, phone, created_at FROM registrations WHERE event_id = ? ORDER BY id",
    args: [event.id],
  });

  const lines = [["姓名", "Email", "電話", "報名時間(UTC)"].map(cell).join(",")];
  for (const row of r.rows) {
    lines.push([row.name, row.email, row.phone, row.created_at].map(cell).join(","));
  }

  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${event.id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
