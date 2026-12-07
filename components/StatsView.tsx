"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchAll } from "@/lib/fetchAll";
import { MONTHS_AR } from "@/lib/dates";

type Stats = { logs: any[]; opened: any[]; resolved: any[] };

export default function StatsView({ devices }: { devices: { id: string; name: string }[] }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [d, setD] = useState<Stats | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    setD(null);
    setErr("");
    (async () => {
      try {
        const supabase = createClient();
        const t0 = new Date(`${year}-01-01T00:00:00`).toISOString();
        const t1 = new Date(`${year + 1}-01-01T00:00:00`).toISOString();
        const [logs, opened, resolved] = await Promise.all([
          fetchAll(supabase, "maintenance_logs", (q) => q.gte("performed_at", `${year}-01-01`).lt("performed_at", `${year + 1}-01-01`)),
          fetchAll(supabase, "tickets", (q) => q.gte("created_at", t0).lt("created_at", t1)),
          fetchAll(supabase, "tickets", (q) => q.gte("resolved_at", t0).lt("resolved_at", t1)),
        ]);
        if (!cancelled) setD({ logs, opened, resolved });
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? "تعذر تحميل الإحصائيات");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year]);

  const calc = useMemo(() => {
    if (!d) return null;
    const rows = MONTHS_AR.map(() => ({ maint: 0, repair: 0, opened: 0, resolved: 0 }));
    d.logs.forEach((l) => {
      const mi = parseInt(String(l.performed_at).slice(5, 7), 10) - 1;
      if (l.kind === "repair") rows[mi].repair++;
      else if (l.kind === "maintenance") rows[mi].maint++;
    });
    d.opened.forEach((t) => rows[new Date(t.created_at).getMonth()].opened++);
    d.resolved.forEach((t) => rows[new Date(t.resolved_at).getMonth()].resolved++);

    const names = Object.fromEntries(devices.map((x) => [x.id, x.name]));
    const faults: Record<string, number> = {};
    d.logs.filter((l) => l.kind === "repair").forEach((l) => (faults[l.device_id] = (faults[l.device_id] ?? 0) + 1));
    d.opened.forEach((t) => t.device_id && (faults[t.device_id] = (faults[t.device_id] ?? 0) + 1));
    const top = Object.entries(faults)
      .map(([id, n]) => ({ name: names[id] ?? "جهاز محذوف", n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 5);

    const durations = d.resolved
      .filter((t) => t.resolved_at && t.created_at)
      .map((t) => (new Date(t.resolved_at).getTime() - new Date(t.created_at).getTime()) / 86400000);
    const avgDays = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;

    return {
      rows,
      top,
      avgDays,
      repairs: rows.reduce((a, r) => a + r.repair, 0),
      maint: rows.reduce((a, r) => a + r.maint, 0),
      opened: rows.reduce((a, r) => a + r.opened, 0),
      resolved: rows.reduce((a, r) => a + r.resolved, 0),
      max: Math.max(1, ...rows.map((r) => Math.max(r.repair, r.maint, r.opened))),
    };
  }, [d, devices]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">الإحصائيات الشهرية</h1>
        <select className="input w-32" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[thisYear, thisYear - 1, thisYear - 2, thisYear - 3].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {err && <p className="card text-red-600">{err}</p>}
      {!d && !err && <p className="text-slate-500">جارٍ التحميل…</p>}

      {calc && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["أعطال / إصلاحات", calc.repairs],
              ["صيانات دورية", calc.maint],
              ["تذاكر جديدة", calc.opened],
              ["تذاكر محلولة", calc.resolved],
            ].map(([label, n]) => (
              <div key={label as string} className="card text-center">
                <div className="text-2xl font-extrabold">{n}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
          </div>

          <div className="card space-y-3">
            <h2 className="font-bold">حسب الشهر</h2>
            <div className="flex gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded bg-red-500" /> أعطال</span>
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded bg-emerald-500" /> صيانة دورية</span>
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded bg-sky-500" /> تذاكر جديدة</span>
            </div>
            <div className="space-y-3">
              {calc.rows.map((r, i) => (
                <div key={i} className="grid grid-cols-[5rem_1fr] items-center gap-3">
                  <div className="text-sm font-bold">{MONTHS_AR[i]}</div>
                  <div className="space-y-1">
                    {(
                      [
                        [r.repair, "bg-red-500"],
                        [r.maint, "bg-emerald-500"],
                        [r.opened, "bg-sky-500"],
                      ] as [number, string][]
                    ).map(([v, color], k) => (
                      <div key={k} className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded bg-slate-100">
                          <div className={`h-2 rounded ${color}`} style={{ width: `${(v / calc.max) * 100}%` }} />
                        </div>
                        <span className="w-6 text-xs tabular-nums text-slate-600">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card">
              <h2 className="mb-2 font-bold">الأجهزة الأكثر أعطالاً</h2>
              {calc.top.length === 0 && <p className="text-sm text-slate-500">لا توجد بيانات.</p>}
              {calc.top.map((t, i) => (
                <div key={i} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0">
                  <span>{t.name}</span>
                  <b>{t.n}</b>
                </div>
              ))}
            </div>
            <div className="card">
              <h2 className="mb-2 font-bold">متوسط زمن حل التذكرة</h2>
              <div className="text-3xl font-extrabold">
                {calc.avgDays == null ? "—" : calc.avgDays < 1 ? "أقل من يوم" : `${calc.avgDays.toFixed(1)} يوم`}
              </div>
              <p className="mt-1 text-xs text-slate-500">للتذاكر التي حُلّت خلال {year}.</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
