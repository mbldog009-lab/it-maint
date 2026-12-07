"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Minus, Plus, Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isLow, type Part, type PartMovement } from "@/lib/types";
import { fmtDate } from "@/lib/dates";
import { useRole } from "@/components/RoleProvider";

type Dev = { id: string; name: string };

export default function PartsBoard({
  initial,
  devices,
  missingTable,
}: {
  initial: Part[];
  devices: Dev[];
  missingTable: boolean;
}) {
  const { canWrite } = useRole();
  const [list, setList] = useState(initial);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", part_no: "", category: "", quantity: "", min: "", location: "", cost: "" });

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return list.filter((p) => !t || [p.name, p.part_no, p.category, p.location].some((v) => (v ?? "").toLowerCase().includes(t)));
  }, [list, q]);
  const lowCount = list.filter(isLow).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim()) return;
    setBusy(true);
    setErr("");
    const supabase = createClient();
    const qty = parseInt(f.quantity || "0", 10) || 0;
    const { data, error } = await supabase
      .from("parts")
      .insert({
        name: f.name.trim(),
        part_no: f.part_no.trim() || null,
        category: f.category.trim() || null,
        quantity: 0,
        min_quantity: parseInt(f.min || "0", 10) || 0,
        location: f.location.trim() || null,
        unit_cost: f.cost ? Number(f.cost) : null,
      })
      .select()
      .single();
    if (error || !data) {
      setBusy(false);
      return setErr("تعذرت الإضافة: " + (error?.message ?? ""));
    }
    let part = data as Part;
    if (qty > 0) {
      const mv = await supabase.from("part_movements").insert({ part_id: part.id, change: qty, reason: "رصيد افتتاحي" });
      if (!mv.error) part = { ...part, quantity: qty };
    }
    setBusy(false);
    setList((l) => [...l, part].sort((a, b) => a.name.localeCompare(b.name)));
    setF({ name: "", part_no: "", category: "", quantity: "", min: "", location: "", cost: "" });
    setShow(false);
  }

  if (missingTable) {
    return (
      <p className="card text-slate-600">
        جداول قطع الغيار غير موجودة بعد. شغّل ملف <b>features_migration.sql</b> في Supabase ثم حدّث الصفحة.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">قطع الغيار</h1>
        {canWrite && (
          <button className="btn-primary" onClick={() => setShow((v) => !v)}>
            <Plus className="h-4 w-4" /> قطعة جديدة
          </button>
        )}
      </div>

      {lowCount > 0 && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
          {lowCount} قطعة مخزونها منخفض أو وصل للحد الأدنى.
        </p>
      )}

      {canWrite && show && (
        <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">اسم القطعة *</label>
            <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">رقم القطعة</label>
            <input className="input" dir="ltr" value={f.part_no} onChange={(e) => setF({ ...f, part_no: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">التصنيف</label>
            <input
              className="input"
              placeholder="رام، قرص، مزود طاقة، كابل…"
              value={f.category}
              onChange={(e) => setF({ ...f, category: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">مكان التخزين</label>
            <input className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الكمية الحالية</label>
            <input className="input" type="number" min={0} value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">الحد الأدنى للتنبيه</label>
            <input className="input" type="number" min={0} value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">سعر الوحدة (اختياري)</label>
            <input className="input" type="number" min={0} step="0.01" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} />
          </div>
          {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "حفظ القطعة"}
            </button>
          </div>
        </form>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
        <input className="input pr-9" placeholder="ابحث باسم القطعة أو رقمها أو تصنيفها" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {shown.length === 0 && <p className="card text-slate-500">لا توجد قطع.</p>}
      <div className="grid gap-3">
        {shown.map((p) => (
          <PartCard
            key={p.id}
            part={p}
            devices={devices}
            onChange={(u) => setList((l) => l.map((x) => (x.id === u.id ? u : x)))}
            onRemove={(id) => setList((l) => l.filter((x) => x.id !== id))}
          />
        ))}
      </div>
    </div>
  );
}

function PartCard({
  part,
  devices,
  onChange,
  onRemove,
}: {
  part: Part;
  devices: Dev[];
  onChange: (p: Part) => void;
  onRemove: (id: string) => void;
}) {
  const { canWrite, isAdmin } = useRole();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<PartMovement[] | null>(null);
  const [mode, setMode] = useState<"in" | "out">("in");
  const [amount, setAmount] = useState("1");
  const [reason, setReason] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState({
    name: part.name,
    part_no: part.part_no ?? "",
    min: String(part.min_quantity),
    location: part.location ?? "",
    cost: part.unit_cost != null ? String(part.unit_cost) : "",
  });

  const low = isLow(part);

  async function loadHistory() {
    const { data } = await supabase
      .from("part_movements")
      .select("*, devices(name)")
      .eq("part_id", part.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setHistory((data ?? []) as PartMovement[]);
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && history === null) loadHistory();
  }

  async function move(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    setBusy(true);
    const { error } = await supabase.from("part_movements").insert({
      part_id: part.id,
      change: mode === "in" ? n : -n,
      reason: reason.trim() || (mode === "in" ? "إدخال للمخزون" : "صرف"),
      device_id: mode === "out" && deviceId ? deviceId : null,
    });
    if (error) {
      setBusy(false);
      return alert(
        /check constraint|23514/i.test(error.message) ? "الكمية في المخزون غير كافية لهذا الصرف." : "تعذر التسجيل: " + error.message
      );
    }
    const { data } = await supabase.from("parts").select("*").eq("id", part.id).single();
    if (data) onChange(data as Part);
    setReason("");
    setAmount("1");
    await loadHistory();
    setBusy(false);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase
      .from("parts")
      .update({
        name: edit.name.trim() || part.name,
        part_no: edit.part_no.trim() || null,
        min_quantity: parseInt(edit.min || "0", 10) || 0,
        location: edit.location.trim() || null,
        unit_cost: edit.cost ? Number(edit.cost) : null,
      })
      .eq("id", part.id)
      .select()
      .single();
    setBusy(false);
    if (error || !data) return alert("تعذر الحفظ: " + (error?.message ?? ""));
    onChange(data as Part);
  }

  async function remove() {
    if (!confirm(`حذف القطعة "${part.name}" مع سجل حركتها؟`)) return;
    const { error } = await supabase.from("parts").delete().eq("id", part.id);
    if (error) return alert("فشل الحذف: " + error.message);
    onRemove(part.id);
  }

  return (
    <div className="card space-y-3">
      <button className="flex w-full items-center justify-between gap-3 text-right" onClick={toggle}>
        <div className="min-w-0">
          <div className="truncate font-bold">{part.name}</div>
          <div className="truncate text-xs text-slate-500">
            {[part.category, part.part_no, part.location].filter(Boolean).join(" · ") || "—"}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-sm font-extrabold ${
              low || part.quantity === 0 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {part.quantity}
          </span>
          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
        </div>
      </button>
      {low && <p className="text-xs font-bold text-red-700">المخزون وصل للحد الأدنى ({part.min_quantity}).</p>}

      {open && (
        <div className="space-y-4 border-t border-slate-100 pt-3">
          {canWrite && (
            <form onSubmit={move} className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode("in")}
                  className={mode === "in" ? "btn bg-emerald-600 text-white" : "btn-ghost"}
                >
                  <Plus className="h-4 w-4" /> إدخال
                </button>
                <button
                  type="button"
                  onClick={() => setMode("out")}
                  className={mode === "out" ? "btn bg-red-600 text-white" : "btn-ghost"}
                >
                  <Minus className="h-4 w-4" /> صرف
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <input className="input" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
                <input className="input" placeholder="السبب (اختياري)" value={reason} onChange={(e) => setReason(e.target.value)} />
                {mode === "out" ? (
                  <select className="input" value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
                    <option value="">— الجهاز (اختياري) —</option>
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span />
                )}
              </div>
              <button className="btn-primary" disabled={busy}>
                تسجيل الحركة
              </button>
            </form>
          )}

          <div>
            <h3 className="mb-2 text-sm font-bold">سجل الحركات</h3>
            {history === null && <p className="text-sm text-slate-500">جارٍ التحميل…</p>}
            {history && history.length === 0 && <p className="text-sm text-slate-500">لا توجد حركات.</p>}
            <div className="grid gap-1">
              {history?.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className={`font-extrabold ${m.change > 0 ? "text-emerald-700" : "text-red-700"}`}>
                    {m.change > 0 ? `+${m.change}` : m.change}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {m.reason}
                    {m.devices?.name ? ` · ${m.devices.name}` : ""}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">{fmtDate(m.created_at)}</span>
                </div>
              ))}
            </div>
          </div>

          {canWrite && (
            <form onSubmit={saveEdit} className="grid gap-2 sm:grid-cols-2">
              <h3 className="text-sm font-bold sm:col-span-2">تعديل البيانات</h3>
              <input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="الاسم" />
              <input className="input" dir="ltr" value={edit.part_no} onChange={(e) => setEdit({ ...edit, part_no: e.target.value })} placeholder="رقم القطعة" />
              <input className="input" type="number" min={0} value={edit.min} onChange={(e) => setEdit({ ...edit, min: e.target.value })} placeholder="الحد الأدنى" />
              <input className="input" value={edit.location} onChange={(e) => setEdit({ ...edit, location: e.target.value })} placeholder="مكان التخزين" />
              <input className="input" type="number" min={0} step="0.01" value={edit.cost} onChange={(e) => setEdit({ ...edit, cost: e.target.value })} placeholder="سعر الوحدة" />
              <div className="flex gap-2 sm:col-span-2">
                <button className="btn-primary" disabled={busy}>
                  حفظ التعديل
                </button>
                {isAdmin && (
                  <button type="button" className="btn-ghost text-red-600" onClick={remove}>
                    <Trash2 className="h-4 w-4" /> حذف القطعة
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
