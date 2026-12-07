"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, CalendarPlus } from "lucide-react";
import { addDays, fmtDate, maintState, maintText, STATE_STYLE, todayStr } from "@/lib/dates";
import { isLow, PRIORITY_LABEL, type Device, type Part, type Ticket } from "@/lib/types";

function buildIcs(devices: Device[]): string {
  const esc = (s: string) => s.replace(/[\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//it-maint//AR", "CALSCALE:GREGORIAN"];
  for (const d of devices) {
    if (!d.next_maintenance) continue;
    const start = d.next_maintenance.replace(/-/g, "");
    const end = addDays(d.next_maintenance, 1).replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${d.id}-${start}@it-maint`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${esc("صيانة: " + d.name)}`,
      `DESCRIPTION:${esc([d.device_type, d.location].filter(Boolean).join(" - "))}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc("صيانة غداً: " + d.name)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function AlertsView({
  devices,
  parts,
  tickets,
}: {
  devices: Device[];
  parts: Part[];
  tickets: Ticket[];
}) {
  const today = todayStr();
  const [perm, setPerm] = useState<string>("unsupported");

  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
  }, []);

  const { overdue, soon } = useMemo(() => {
    const rows = devices
      .map((d) => ({ d, m: maintState(d.next_maintenance, today) }))
      .filter((x) => x.d.next_maintenance);
    return {
      overdue: rows.filter((x) => x.m.state === "overdue"),
      soon: rows.filter((x) => x.m.state !== "overdue" && x.m.days <= 14 && x.m.state !== "none"),
    };
  }, [devices, today]);
  const low = parts.filter(isLow);
  const urgent = tickets.filter((t) => t.priority === "high");

  async function enableNotifications() {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === "granted") new Notification("تم تفعيل التنبيهات", { body: "ستصلك تنبيه يومي عند فتح الموقع إن وُجدت صيانة مستحقة." });
  }

  function downloadIcs() {
    const blob = new Blob([buildIcs(devices)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "maintenance-calendar.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const none = overdue.length + soon.length + low.length + urgent.length === 0;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold">تنبيهات الصيانة</h1>

      <div className="card space-y-3">
        <p className="text-sm text-slate-600">
          التنبيهات تظهر هنا وعلى أزرار الشريط العلوي. لتصلك على جوالك أو حاسبك حتى بدون فتح الموقع، أضف المواعيد إلى
          تقويمك (يذكّرك قبل الموعد بيوم)، وفعّل إشعار المتصفح ليُنبّهك عند فتح الموقع.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={downloadIcs}>
            <CalendarPlus className="h-4 w-4" /> إضافة المواعيد إلى التقويم (.ics)
          </button>
          {perm === "default" && (
            <button className="btn-ghost" onClick={enableNotifications}>
              <Bell className="h-4 w-4" /> تفعيل إشعار المتصفح
            </button>
          )}
          {perm === "granted" && <span className="self-center text-sm font-bold text-emerald-700">إشعار المتصفح مفعّل</span>}
          {perm === "denied" && <span className="self-center text-sm text-red-600">الإشعارات محظورة من إعدادات المتصفح</span>}
        </div>
        <p className="text-xs text-slate-500">
          ملف التقويم لقطة بالمواعيد الحالية. بعد تحديث المواعيد في الموقع حمّله وأضفه من جديد.
        </p>
      </div>

      {none && <p className="card text-emerald-700">لا توجد تنبيهات الآن. كل شيء على ما يرام.</p>}

      {overdue.length > 0 && (
        <Group title="صيانة متأخرة" count={overdue.length}>
          {overdue.map(({ d, m }) => (
            <DeviceRow key={d.id} d={d} text={maintText(m.state, m.days)} style={STATE_STYLE[m.state]} />
          ))}
        </Group>
      )}
      {soon.length > 0 && (
        <Group title="صيانة خلال 14 يوماً" count={soon.length}>
          {soon.map(({ d, m }) => (
            <DeviceRow key={d.id} d={d} text={maintText(m.state, m.days)} style={STATE_STYLE[m.state]} />
          ))}
        </Group>
      )}
      {low.length > 0 && (
        <Group title="قطع غيار مخزونها منخفض" count={low.length}>
          {low.map((p) => (
            <Link key={p.id} href="/admin/parts" className="card flex items-center justify-between hover:bg-slate-50">
              <span className="font-bold">{p.name}</span>
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                {p.quantity} من حد أدنى {p.min_quantity}
              </span>
            </Link>
          ))}
        </Group>
      )}
      {urgent.length > 0 && (
        <Group title="تذاكر دعم عاجلة مفتوحة" count={urgent.length}>
          {urgent.map((t) => (
            <Link key={t.id} href="/admin/support" className="card flex items-center justify-between hover:bg-slate-50">
              <span className="font-bold">{t.title}</span>
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">{PRIORITY_LABEL[t.priority]}</span>
            </Link>
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">
        {title} ({count})
      </h2>
      <div className="grid gap-2">{children}</div>
    </section>
  );
}

function DeviceRow({ d, text, style }: { d: Device; text: string; style: string }) {
  return (
    <Link href={`/admin/d/${d.id}`} className="card flex items-center justify-between gap-3 hover:bg-slate-50">
      <div className="min-w-0">
        <div className="truncate font-bold">{d.name}</div>
        <div className="truncate text-xs text-slate-500">{[d.device_type, d.location].filter(Boolean).join(" · ")}</div>
      </div>
      <div className="shrink-0 text-left">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${style}`}>{text}</span>
        <div className="mt-1 text-xs text-slate-500">{fmtDate(d.next_maintenance)}</div>
      </div>
    </Link>
  );
}
