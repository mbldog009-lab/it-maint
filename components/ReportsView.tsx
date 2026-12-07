"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, PRIORITY_LABEL, TICKET_STATUS_LABEL } from "@/lib/types";
import { fmtDate, monthRange, MONTHS_AR, todayStr } from "@/lib/dates";

type Data = { logs: any[]; tickets: any[]; moves: any[] };

export default function ReportsView({
  devices,
  initialDevice,
}: {
  devices: { id: string; name: string }[];
  initialDevice: string;
}) {
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [device, setDevice] = useState(initialDevice || "all");
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const supabase = createClient();
      const r = monthRange(month);
      const t0 = new Date(`${r.start}T00:00:00`).toISOString();
      const t1 = new Date(`${r.endExclusive}T00:00:00`).toISOString();
      let lq: any = supabase
        .from("maintenance_logs")
        .select("*, devices(name)")
        .gte("performed_at", r.start)
        .lt("performed_at", r.endExclusive)
        .order("performed_at");
      let tq: any = supabase
        .from("tickets")
        .select("*, devices(name)")
        .gte("created_at", t0)
        .lt("created_at", t1)
        .order("created_at");
      let mq: any = supabase
        .from("part_movements")
        .select("*, parts(name), devices(name)")
        .gte("created_at", t0)
        .lt("created_at", t1)
        .order("created_at");
      if (device !== "all") {
        lq = lq.eq("device_id", device);
        tq = tq.eq("device_id", device);
        mq = mq.eq("device_id", device);
      }
      const [a, b, c] = await Promise.all([lq, tq, mq]);
      if (cancelled) return;
      setData({ logs: a.data ?? [], tickets: b.data ?? [], moves: c.data ?? [] });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [month, device]);

  const [y, m] = month.split("-").map(Number);
  const deviceName = device === "all" ? "كل الأجهزة" : devices.find((d) => d.id === device)?.name ?? "";
  const repairs = data?.logs.filter((l) => l.kind === "repair").length ?? 0;
  const maint = data?.logs.filter((l) => l.kind === "maintenance").length ?? 0;
  const resolved = data?.tickets.filter((t) => t.status === "resolved").length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-end">
        <div>
          <label className="mb-1 block text-sm font-medium">الشهر</label>
          <input className="input" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
        <div className="sm:w-64">
          <label className="mb-1 block text-sm font-medium">الجهاز</label>
          <select className="input" value={device} onChange={(e) => setDevice(e.target.value)}>
            <option value="all">كل الأجهزة</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-primary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> طباعة / حفظ PDF
        </button>
      </div>
      <p className="text-xs text-slate-500 print:hidden">
        اضغط «طباعة / حفظ PDF» ثم اختر الوجهة «حفظ كـ PDF» (Save as PDF) من نافذة الطباعة.
      </p>

      <div className="space-y-5">
        <div className="border-b border-slate-300 pb-3">
          <h1 className="text-2xl font-extrabold">تقرير الصيانة والدعم الفني</h1>
          <p className="mt-1 text-sm text-slate-600">
            {MONTHS_AR[m - 1]} {y} · {deviceName} · أُنشئ في {fmtDate(todayStr())}
          </p>
        </div>

        {loading && <p className="text-slate-500">جارٍ التحميل…</p>}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["صيانات دورية", maint],
                ["أعطال / إصلاحات", repairs],
                ["تذاكر جديدة", data.tickets.length],
                ["تذاكر محلولة", resolved],
              ].map(([label, n]) => (
                <div key={label as string} className="card text-center">
                  <div className="text-2xl font-extrabold">{n}</div>
                  <div className="text-xs text-slate-500">{label}</div>
                </div>
              ))}
            </div>

            <Section title="سجل الصيانة والملاحظات" empty={data.logs.length === 0}>
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-500">
                    <th className="py-2">التاريخ</th>
                    <th>الجهاز</th>
                    <th>النوع</th>
                    <th>التفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {data.logs.map((l) => (
                    <tr key={l.id} className="border-b border-slate-100 align-top">
                      <td className="py-2 whitespace-nowrap">{fmtDate(l.performed_at)}</td>
                      <td>{l.devices?.name ?? "—"}</td>
                      <td>{KIND_LABEL[l.kind as keyof typeof KIND_LABEL]}</td>
                      <td className="whitespace-pre-wrap">{l.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>

            <Section title="تذاكر الدعم الفني" empty={data.tickets.length === 0}>
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-500">
                    <th className="py-2">التاريخ</th>
                    <th>الجهاز</th>
                    <th>المشكلة</th>
                    <th>الأولوية</th>
                    <th>الحالة</th>
                    <th>الحل</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tickets.map((t) => (
                    <tr key={t.id} className="border-b border-slate-100 align-top">
                      <td className="py-2 whitespace-nowrap">{fmtDate(t.created_at)}</td>
                      <td>{t.devices?.name ?? "—"}</td>
                      <td>{t.title}</td>
                      <td>{PRIORITY_LABEL[t.priority as keyof typeof PRIORITY_LABEL]}</td>
                      <td>{TICKET_STATUS_LABEL[t.status as keyof typeof TICKET_STATUS_LABEL]}</td>
                      <td>{t.resolution ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>

            <Section title="حركة قطع الغيار" empty={data.moves.length === 0}>
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-500">
                    <th className="py-2">التاريخ</th>
                    <th>القطعة</th>
                    <th>الكمية</th>
                    <th>الجهاز</th>
                    <th>السبب</th>
                  </tr>
                </thead>
                <tbody>
                  {data.moves.map((mv) => (
                    <tr key={mv.id} className="border-b border-slate-100">
                      <td className="py-2 whitespace-nowrap">{fmtDate(mv.created_at)}</td>
                      <td>{mv.parts?.name ?? "—"}</td>
                      <td dir="ltr" className="text-right font-bold">
                        {mv.change > 0 ? `+${mv.change}` : mv.change}
                      </td>
                      <td>{mv.devices?.name ?? "—"}</td>
                      <td>{mv.reason ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty: boolean; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">{title}</h2>
      {empty ? <p className="text-sm text-slate-500">لا توجد بيانات في هذه الفترة.</p> : children}
    </section>
  );
}
