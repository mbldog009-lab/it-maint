"use client";

import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ROLE_HINT, ROLE_LABEL, type Role } from "@/lib/roles";
import { fmtDate } from "@/lib/dates";

type Staff = { user_id: string; email: string; role: Role; created_at: string };

function explain(msg: string): string {
  if (msg.includes("user_not_found"))
    return "لا يوجد مستخدم بهذا الإيميل. أنشئه أولاً من Supabase ← Authentication ← Users ← Add user، ثم أضفه هنا.";
  if (msg.includes("cannot_demote_self")) return "لا يمكنك تخفيض صلاحية حسابك أنت.";
  if (msg.includes("cannot_remove_self")) return "لا يمكنك حذف حسابك أنت.";
  if (msg.includes("not_allowed")) return "هذه العملية للمدير فقط.";
  return msg;
}

export default function UsersManager({ initial, me, missing }: { initial: Staff[]; me: string; missing: boolean }) {
  const supabase = createClient();
  const [list, setList] = useState(initial);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("technician");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function reload() {
    const { data } = await supabase.rpc("list_staff");
    setList((data ?? []) as Staff[]);
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setErr("");
    const { error } = await supabase.rpc("set_staff", { p_email: email.trim(), p_role: role });
    setBusy(false);
    if (error) return setErr(explain(error.message));
    setEmail("");
    await reload();
  }

  async function changeRole(s: Staff, r: Role) {
    const { error } = await supabase.rpc("set_staff", { p_email: s.email, p_role: r });
    if (error) alert(explain(error.message));
    await reload();
  }

  async function remove(s: Staff) {
    if (!confirm(`إزالة صلاحية الدخول عن ${s.email}؟ (لا يُحذف حسابه من Supabase)`)) return;
    const { error } = await supabase.rpc("remove_staff", { p_user: s.user_id });
    if (error) alert(explain(error.message));
    await reload();
  }

  if (missing) {
    return (
      <p className="card text-slate-600">
        دوال إدارة المستخدمين غير موجودة بعد. شغّل ملف <b>features_migration.sql</b> في Supabase ثم حدّث الصفحة.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold">المستخدمون والصلاحيات</h1>

      <div className="card space-y-1 text-sm text-slate-600">
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <div key={r}>
            <b className="text-slate-900">{ROLE_LABEL[r]}:</b> {ROLE_HINT[r]}
          </div>
        ))}
      </div>

      <form onSubmit={add} className="card space-y-3">
        <h2 className="font-bold">إضافة مستخدم</h2>
        <p className="text-xs text-slate-500">
          أنشئ حسابه أولاً من Supabase ← Authentication ← Users ← Add user (مع Auto Confirm)، ثم اكتب إيميله هنا واختر دوره.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            type="email"
            dir="ltr"
            placeholder="email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <select className="input sm:w-44" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
          <button className="btn-primary shrink-0" disabled={busy}>
            <UserPlus className="h-4 w-4" /> إضافة
          </button>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
      </form>

      <div className="grid gap-2">
        {list.map((s) => (
          <div key={s.user_id} className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div dir="ltr" className="truncate text-right font-bold">
                {s.email}
                {s.user_id === me && <span className="mr-2 text-xs font-normal text-slate-500">(أنت)</span>}
              </div>
              <div className="text-xs text-slate-500">أُضيف في {fmtDate(s.created_at)}</div>
            </div>
            <div className="flex items-center gap-2">
              <select
                className="input w-40"
                value={s.role}
                disabled={s.user_id === me}
                onChange={(e) => changeRole(s, e.target.value as Role)}
              >
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
              {s.user_id !== me && (
                <button className="btn-ghost text-red-600" onClick={() => remove(s)} aria-label="إزالة">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
