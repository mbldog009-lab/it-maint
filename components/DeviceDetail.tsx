"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, FileText, Plus, Save, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  KIND_LABEL,
  PRIORITY_LABEL,
  type Device,
  type LogKind,
  type MaintLog,
  type Priority,
  type Ticket,
} from "@/lib/types";
import { addDays, fmtDate, maintState, maintText, STATE_STYLE, todayStr } from "@/lib/dates";
import TicketCard from "@/components/TicketCard";
import DeviceQr from "@/components/DeviceQr";
import { useRole } from "@/components/RoleProvider";

const KIND_STYLE: Record<LogKind, string> = {
  maintenance: "bg-emerald-100 text-emerald-700",
  repair: "bg-red-100 text-red-700",
  note: "bg-slate-100 text-slate-600",
};

export default function DeviceDetail({
  device,
  initialLogs,
  initialTickets,
}: {
  device: Device;
  initialLogs: MaintLog[];
  initialTickets: Ticket[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const { canWrite, isAdmin } = useRole();
  const today = todayStr();

  const [d, setD] = useState(device);
  const [form, setForm] = useState({
    name: device.name,
    device_type: device.device_type ?? "",
    location: device.location ?? "",
    serial: device.serial ?? "",
    notes: device.notes ?? "",
    interval_days: device.interval_days ? String(device.interval_days) : "",
    next_maintenance: device.next_maintenance ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [logs, setLogs] = useState(initialLogs);
  const [kind, setKind] = useState<LogKind>("note");
  const [note, setNote] = useState("");
  const [when, setWhen] = useState(today);
  const [addingLog, setAddingLog] = useState(false);

  const [tickets, setTickets] = useState(initialTickets);
  const [tTitle, setTTitle] = useState("");
  const [tPrio, setTPrio] = useState<Priority>("medium");

  const m = maintState(d.next_maintenance, today);

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const interval = form.interval_days ? parseInt(form.interval_days, 10) : null;
    const { data, error } = await supabase
      .from("devices")
      .update({
        name: form.name.trim() || d.name,
        device_type: form.device_type.trim() || null,
        location: form.location.trim() || null,
        serial: form.serial.trim() || null,
        notes: form.notes.trim() || null,
        interval_days: interval,
        next_maintenance: form.next_maintenance || null,
      })
      .eq("id", d.id)
      .select()
      .single();
    setSaving(false);
    if (error || !data) return alert("تعذر الحفظ: " + (error?.message ?? ""));
    setD(data as Device);
    setSaved(true);
    router.refresh();
  }

  async function addLog(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setAddingLog(true);
    const { data, error } = await supabase
      .from("maintenance_logs")
      .insert({ device_id: d.id, kind, note: note.trim(), performed_at: when || today })
      .select()
      .single();
    setAddingLog(false);
    if (error || !data) return alert("تعذر الحفظ: " + (error?.message ?? ""));
    setLogs((l) => [data as MaintLog, ...l]);
    setNote("");
  }

  async function markDone() {
    const text = prompt("ملاحظات هذه الصيانة (اختياري):", "") ;
    if (text === null) return;
    const { data: log, error: e1 } = await supabase
      .from("maintenance_logs")
      .insert({ device_id: d.id, kind: "maintenance", note: text.trim() || "تمت الصيانة الدورية", performed_at: today })
      .select()
      .single();
    if (e1 || !log) return alert("تعذر التسجيل: " + (e1?.message ?? ""));
    const next = d.interval_days ? addDays(today, d.interval_days) : null;
    const { data, error: e2 } = await supabase
      .from("devices")
      .update({ last_maintenance: today, next_maintenance: next })
      .eq("id", d.id)
      .select()
      .single();
    if (e2 || !data) return alert("سُجلت الصيانة لكن تعذر تحديث الموعد: " + (e2?.message ?? ""));
    setLogs((l) => [log as MaintLog, ...l]);
    setD(data as Device);
    setForm((x) => ({ ...x, next_maintenance: (data as Device).next_maintenance ?? "" }));
    if (!next) alert("سُجلت الصيانة. حدّد «الصيانة كل (يوم)» أو موعداً قادماً ليصلك التذكير.");
    router.refresh();
  }

  async function removeLog(id: string) {
    if (!confirm("حذف هذه الملاحظة؟")) return;
    const { error } = await supabase.from("maintenance_logs").delete().eq("id", id);
    if (error) return alert("فشل الحذف: " + error.message);
    setLogs((l) => l.filter((x) => x.id !== id));
  }

  async function addTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!tTitle.trim()) return;
    const { data, error } = await supabase
      .from("tickets")
      .insert({ device_id: d.id, title: tTitle.trim(), priority: tPrio })
      .select()
      .single();
    if (error || !data) return alert("تعذر الإنشاء: " + (error?.message ?? ""));
    setTickets((l) => [data as Ticket, ...l]);
    setTTitle("");
    router.refresh();
  }

  async function removeDevice() {
    if (!confirm(`حذف الجهاز "${d.name}" مع كل ملاحظاته؟`)) return;
    const { error } = await supabase.from("devices").delete().eq("id", d.id);
    if (error) return alert("فشل الحذف: " + error.message);
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Link href="/admin" className="btn-ghost w-fit">
        <ArrowRight className="h-4 w-4" /> كل الأجهزة
      </Link>

      <div className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold">{d.name}</h1>
          <div className="mt-1 text-sm text-slate-500">
            {[d.device_type, d.location].filter(Boolean).join(" · ") || "—"}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATE_STYLE[m.state]}`}>
              {maintText(m.state, m.days)}
            </span>
            <span className="text-slate-500">الموعد القادم: {fmtDate(d.next_maintenance)}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">آخر صيانة: {fmtDate(d.last_maintenance)}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href={`/admin/reports?device=${d.id}`} className="btn-ghost">
            <FileText className="h-4 w-4" /> تقرير PDF
          </Link>
          {canWrite && (
            <button className="btn-primary" onClick={markDone}>
              <CheckCircle2 className="h-4 w-4" /> تمّت الصيانة اليوم
            </button>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">ملاحظات الصيانة</h2>
        {canWrite && (
        <form onSubmit={addLog} className="card space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as LogKind)}>
              {(Object.keys(KIND_LABEL) as LogKind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
            <input className="input" type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <textarea
            className="input min-h-24"
            placeholder="اكتب ما تم فعله أو ما لاحظته على الجهاز…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button className="btn-primary" disabled={addingLog}>
            <Plus className="h-4 w-4" /> إضافة الملاحظة
          </button>
        </form>
        )}
        {logs.length === 0 && <p className="card text-slate-500">لا توجد ملاحظات بعد.</p>}
        <div className="grid gap-2">
          {logs.map((l) => (
            <div key={l.id} className="card flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-bold ${KIND_STYLE[l.kind]}`}>{KIND_LABEL[l.kind]}</span>
                  <span className="text-slate-500">{fmtDate(l.performed_at)}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{l.note}</p>
              </div>
              {isAdmin && (
                <button className="btn-ghost text-red-600" onClick={() => removeLog(l.id)} aria-label="حذف">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">الدعم الفني لهذا الجهاز</h2>
        {canWrite && (
        <form onSubmit={addTicket} className="card flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            placeholder="مشكلة جديدة في هذا الجهاز…"
            value={tTitle}
            onChange={(e) => setTTitle(e.target.value)}
          />
          <select className="input sm:w-40" value={tPrio} onChange={(e) => setTPrio(e.target.value as Priority)}>
            {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
          <button className="btn-primary shrink-0">
            <Plus className="h-4 w-4" /> تذكرة
          </button>
        </form>
        )}
        {tickets.length === 0 && <p className="card text-slate-500">لا توجد تذاكر لهذا الجهاز.</p>}
        <div className="grid gap-3">
          {tickets.map((t) => (
            <TicketCard
              key={t.id}
              t={t}
              onChange={(u) => setTickets((l) => l.map((x) => (x.id === u.id ? u : x)))}
              onRemove={(id) => setTickets((l) => l.filter((x) => x.id !== id))}
            />
          ))}
        </div>
      </section>

      <DeviceQr id={d.id} name={d.name} />

      <section className="space-y-3">
        <h2 className="text-lg font-bold">بيانات الجهاز والتذكير</h2>
        <form onSubmit={saveInfo} className="card grid gap-3 sm:grid-cols-2">
          <fieldset disabled={!canWrite} className="contents">
          <div>
            <label className="mb-1 block text-sm font-medium">الاسم</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">النوع</label>
            <input
              className="input"
              value={form.device_type}
              onChange={(e) => setForm({ ...form, device_type: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الموقع</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الرقم التسلسلي</label>
            <input
              className="input"
              dir="ltr"
              value={form.serial}
              onChange={(e) => setForm({ ...form, serial: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الصيانة كل (يوم)</label>
            <input
              className="input"
              type="number"
              min={1}
              value={form.interval_days}
              onChange={(e) => setForm({ ...form, interval_days: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">موعد الصيانة القادم</label>
            <input
              className="input"
              type="date"
              value={form.next_maintenance}
              onChange={(e) => setForm({ ...form, next_maintenance: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">وصف عام</label>
            <textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <button className="btn-primary" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? "جارٍ الحفظ…" : "حفظ التعديلات"}
            </button>
            {saved && <span className="text-sm font-medium text-emerald-700">تم الحفظ</span>}
          </div>
          </fieldset>
        </form>
        {isAdmin && (
          <button className="btn-ghost text-red-600" onClick={removeDevice}>
            <Trash2 className="h-4 w-4" /> حذف الجهاز
          </button>
        )}
      </section>
    </div>
  );
}
