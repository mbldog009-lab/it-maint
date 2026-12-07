"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PRIORITY_LABEL, TICKET_STATUS_LABEL, type Priority, type Ticket, type TicketStatus } from "@/lib/types";
import TicketCard from "@/components/TicketCard";
import { useRole } from "@/components/RoleProvider";

export default function SupportBoard({
  initial,
  devices,
}: {
  initial: Ticket[];
  devices: { id: string; name: string }[];
}) {
  const { canWrite } = useRole();
  const [list, setList] = useState(initial);
  const [filter, setFilter] = useState<"all" | TicketStatus>("all");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ title: "", description: "", reporter: "", device_id: "", priority: "medium" as Priority });

  const names = Object.fromEntries(devices.map((d) => [d.id, d.name]));
  const shown = list.filter((t) => filter === "all" || t.status === filter);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!f.title.trim()) return;
    setBusy(true);
    setErr("");
    const { data, error } = await createClient()
      .from("tickets")
      .insert({
        title: f.title.trim(),
        description: f.description.trim() || null,
        reporter: f.reporter.trim() || null,
        device_id: f.device_id || null,
        priority: f.priority,
      })
      .select()
      .single();
    setBusy(false);
    if (error || !data) return setErr("تعذر الإنشاء: " + (error?.message ?? ""));
    setList((l) => [data as Ticket, ...l]);
    setF({ title: "", description: "", reporter: "", device_id: "", priority: "medium" });
    setShow(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">الدعم الفني</h1>
        {canWrite && (
          <button className="btn-primary" onClick={() => setShow((v) => !v)}>
            <Plus className="h-4 w-4" /> تذكرة جديدة
          </button>
        )}
      </div>

      {canWrite && show && (
        <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">عنوان المشكلة *</label>
            <input className="input" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">التفاصيل</label>
            <textarea
              className="input min-h-24"
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الجهاز</label>
            <select className="input" value={f.device_id} onChange={(e) => setF({ ...f, device_id: e.target.value })}>
              <option value="">— بدون جهاز —</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الأولوية</label>
            <select
              className="input"
              value={f.priority}
              onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}
            >
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">اسم المُبلِّغ</label>
            <input className="input" value={f.reporter} onChange={(e) => setF({ ...f, reporter: e.target.value })} />
          </div>
          {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "حفظ التذكرة"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {(["all", "open", "in_progress", "resolved"] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={filter === s ? "btn bg-slate-900 text-white" : "btn-ghost"}>
            {s === "all" ? "الكل" : TICKET_STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="card text-slate-500">لا توجد تذاكر.</p>}
      <div className="grid gap-3">
        {shown.map((t) => (
          <TicketCard
            key={t.id}
            t={t}
            showDevice
            deviceName={t.device_id ? names[t.device_id] ?? null : null}
            onChange={(u) => setList((l) => l.map((x) => (x.id === u.id ? u : x)))}
            onRemove={(id) => setList((l) => l.filter((x) => x.id !== id))}
          />
        ))}
      </div>
    </div>
  );
}
