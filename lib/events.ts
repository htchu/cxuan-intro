import { db, ensureSchema } from "./db";

export type Event = {
  id: number;
  title: string;
  starts_at: string; // 台北時間 YYYY-MM-DDTHH:mm
  location: string;
  address: string;
  description: string;
};

// 目前進行中的活動（同時間最多一場）
export async function getActiveEvent(): Promise<Event | null> {
  await ensureSchema();
  const r = await db().execute(
    `SELECT id, title, starts_at, location, address, description
     FROM events WHERE is_active = 1`,
  );
  const row = r.rows[0];
  if (!row) return null;
  return {
    id: Number(row.id),
    title: String(row.title),
    starts_at: String(row.starts_at),
    location: String(row.location),
    address: String(row.address ?? ""),
    description: String(row.description ?? ""),
  };
}

const TZ = "Asia/Taipei";

// 資料庫存的是台北本地時間，加上 +08:00 後再格式化，避免伺服器時區造成誤差
export function formatEventTime(startsAt: string): string {
  const date = new Date(`${startsAt}:00+08:00`);
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: TZ,
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

export function isValidStartsAt(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}:00+08:00`));
}
