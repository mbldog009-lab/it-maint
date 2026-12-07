const pad = (n: number) => String(n).padStart(2, "0");

/** تاريخ اليوم بصيغة yyyy-mm-dd حسب توقيت جهاز المستخدم */
export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** عدد الأيام من a إلى b (موجب إذا كان b بعد a) */
export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function fmtDate(s: string | null): string {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("ar-u-nu-latn", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d))
  );
}

export type MaintState = "none" | "overdue" | "today" | "soon" | "ok";
export const SOON_DAYS = 7;

export function maintState(next: string | null, today: string): { state: MaintState; days: number } {
  if (!next) return { state: "none", days: 0 };
  const days = daysBetween(today, next);
  if (days < 0) return { state: "overdue", days };
  if (days === 0) return { state: "today", days };
  if (days <= SOON_DAYS) return { state: "soon", days };
  return { state: "ok", days };
}

export function maintText(state: MaintState, days: number): string {
  switch (state) {
    case "none":
      return "لا يوجد موعد";
    case "overdue":
      return `متأخرة ${Math.abs(days)} يوم`;
    case "today":
      return "الصيانة اليوم";
    case "soon":
      return `بعد ${days} يوم`;
    default:
      return `بعد ${days} يوم`;
  }
}

export const STATE_STYLE: Record<MaintState, string> = {
  none: "bg-slate-100 text-slate-600",
  overdue: "bg-red-100 text-red-700",
  today: "bg-amber-100 text-amber-800",
  soon: "bg-amber-100 text-amber-800",
  ok: "bg-emerald-100 text-emerald-700",
};

export const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

/** حدود شهر بصيغة yyyy-mm: البداية والنهاية (غير شاملة) */
export function monthRange(ym: string): { start: string; endExclusive: string } {
  const [y, m] = ym.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { start: `${y}-${pad(m)}-01`, endExclusive: `${ny}-${pad(nm)}-01` };
}
