"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, LifeBuoy, Plus, Search, Monitor } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Device } from "@/lib/types";
import { addDays, fmtDate, maintState, maintText, STATE_STYLE, todayStr } from "@/lib/dates";
import { useRole } from "@/components/RoleProvider";

export default function DeviceDashboard({ initial, openTickets }: { initial: Device[]; openTickets: number }) {
  const router = useRouter();
  const { canWrite } = useRole();
  const today = todayStr();
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(initial.length === 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", device_type: "", location: "", serial: "", interval_days: "", next: "" });

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return initial
      .filter((d) =>
        !term ? true : [d.name, d.device_type, d.location, d.serial].some((v) => (v ?? "").toLowerCase().includes(term))
      )
      .map((d) => ({ d, m: maintState(d.next_maintenance, today) }))
      .sort((a, b) => {
        if (!a.d.next_maintenance && !b.d.next_maintenance) return a.d.name.localeCompare(b.d.name);
        if (!a.d.next_maintenance) return 1;
        if (!b.d.next_maintenance) return -1;
        return a.d.next_maintenance.localeCompare(b.d.next_maintenance);
      });
  }, [initial, q, today]);

  const overdue = initial.filter((d) => maintState(d.next_maintenance, today).state === "overdue").length;
  const soon = initial.filter((d) => {
    const s = maintState(d.next_maintenance, today).state;
    return s === "soon" || s === "today";
  }).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim()) return;
    setBusy(true);
    setErr("");
    const interval = f.interval_days ? parseInt(f.interval_days, 10) : null;
    const next = f.next || (interval ? addDays(today, interval) : null);
    const { data, error } = await createClient()
      .from("devices")
      .insert({
        name: f.name.trim(),
        device_type: f.device_type.trim() || null,
        location: f.location.trim() || null,
        serial: f.serial.trim() || null,
        interval_days: interval,
        next_maintenance: next,
      })
      .select()
      .single();
    setBusy(false);
    if (error || !data) return setErr("تعذرت الإضافة: " + (error?.message ?? ""));
    router.push(`/admin/d/${data.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-extrabold">{overdue}</div>
            <div className="text-xs text-slate-500">صيانة متأخرة</div>
          </div>
        </div>
        <div className="card flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <CalendarClock className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-extrabold">{soon}</div>
            <div className="text-xs text-slate-500">صيانة خلال 7 أيام</div>
          </div>
        </div>
        <Link href="/admin/support" className="card flex items-center gap-3 hover:bg-slate-50">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <LifeBuoy className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-extrabold">{openTickets}</div>
            <div className="text-xs text-slate-500">تذاكر دعم مفتوحة</div>
          </div>
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="ابحث باسم الجهاز أو الموقع أو الرقم التسلسلي"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {canWrite && (
          <button className="btn-primary" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-4 w-4" /> إضافة جهاز
          </button>
        )}
      </div>

      {canWrite && showAdd && (
        <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">اسم الجهاز *</label>
            <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">النوع</label>
            <input
              className="input"
              list="types"
              placeholder="حاسب مكتبي، لابتوب، طابعة…"
              value={f.device_type}
              onChange={(e) => setF({ ...f, device_type: e.target.value })}
            />
            <datalist id="types">
              {["حاسب مكتبي", "لابتوب", "طابعة", "سيرفر", "راوتر / شبكة", "شاشة عرض", "جهاز آخر"].map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الموقع</label>
            <input className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الرقم التسلسلي</label>
            <input className="input" dir="ltr" value={f.serial} onChange={(e) => setF({ ...f, serial: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الصيانة كل (يوم)</label>
            <input
              className="input"
              type="number"
              min={1}
              placeholder="مثال: 90"
              value={f.interval_days}
              onChange={(e) => setF({ ...f, interval_days: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">موعد الصيانة القادم</label>
            <input className="input" type="date" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
            <p className="mt-1 text-xs text-slate-500">إن تركته فارغاً وحدّدت عدد الأيام يُحسب تلقائياً من اليوم.</p>
          </div>
          {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "حفظ الجهاز"}
            </button>
          </div>
        </form>
      )}

      <h2 className="text-lg font-bold">الأجهزة ({rows.length})</h2>
      {rows.length === 0 && <p className="card text-slate-500">لا توجد أجهزة مطابقة.</p>}
      <div className="grid gap-3">
        {rows.map(({ d, m }) => (
          <Link key={d.id} href={`/admin/d/${d.id}`} className="card flex items-center justify-between gap-3 hover:bg-slate-50">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Monitor className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="truncate font-bold">{d.name}</div>
                <div className="truncate text-xs text-slate-500">
                  {[d.device_type, d.location].filter(Boolean).join(" · ") || "—"}
                </div>
              </div>
            </div>
            <div className="shrink-0 text-left">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATE_STYLE[m.state]}`}>
                {maintText(m.state, m.days)}
              </span>
              <div className="mt-1 text-xs text-slate-500">{fmtDate(d.next_maintenance)}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
