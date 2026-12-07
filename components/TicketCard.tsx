"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  PRIORITY_LABEL,
  TICKET_STATUS_LABEL,
  type Ticket,
  type TicketStatus,
} from "@/lib/types";
import { fmtDate } from "@/lib/dates";
import { useRole } from "@/components/RoleProvider";

const PRIO_STYLE = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-700",
} as const;

export default function TicketCard({
  t,
  deviceName,
  showDevice = false,
  onChange,
  onRemove,
}: {
  t: Ticket;
  deviceName?: string | null;
  showDevice?: boolean;
  onChange: (t: Ticket) => void;
  onRemove: (id: string) => void;
}) {
  const { canWrite, isAdmin } = useRole();
  const [resolution, setResolution] = useState(t.resolution ?? "");
  const [busy, setBusy] = useState(false);

  async function setStatus(status: TicketStatus) {
    setBusy(true);
    const patch = {
      status,
      resolution: status === "resolved" ? resolution.trim() || null : t.resolution,
      resolved_at: status === "resolved" ? new Date().toISOString() : null,
    };
    const { data, error } = await createClient().from("tickets").update(patch).eq("id", t.id).select().single();
    setBusy(false);
    if (error || !data) return alert("تعذر التحديث: " + (error?.message ?? ""));
    onChange(data as Ticket);
  }

  async function remove() {
    if (!confirm("حذف هذه التذكرة؟")) return;
    const { error } = await createClient().from("tickets").delete().eq("id", t.id);
    if (error) return alert("فشل الحذف: " + error.message);
    onRemove(t.id);
  }

  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-bold">{t.title}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className={`rounded-full px-2 py-0.5 font-bold ${PRIO_STYLE[t.priority]}`}>
              {PRIORITY_LABEL[t.priority]}
            </span>
            {showDevice &&
              (t.device_id ? (
                <Link href={`/admin/d/${t.device_id}`} className="underline">
                  {deviceName ?? "جهاز"}
                </Link>
              ) : (
                <span>بدون جهاز</span>
              ))}
            {t.reporter && <span>المُبلِّغ: {t.reporter}</span>}
            <span>{fmtDate(t.created_at)}</span>
          </div>
        </div>
        {isAdmin && (
          <button className="btn-ghost text-red-600" onClick={remove} aria-label="حذف">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
      {t.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{t.description}</p>}
      {t.status === "resolved" && t.resolution && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">الحل: {t.resolution}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {(["open", "in_progress", "resolved"] as TicketStatus[]).map((s) => (
          <button
            key={s}
            disabled={busy || t.status === s || !canWrite}
            onClick={() => setStatus(s)}
            className={t.status === s ? "btn bg-slate-900 text-white" : "btn-ghost"}
          >
            {TICKET_STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {canWrite && t.status !== "resolved" && (
        <input
          className="input"
          placeholder="ما الحل؟ (اختياري — يُحفظ عند الضغط على «تم الحل»)"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
        />
      )}
    </div>
  );
}
