import Link from "next/link";
import { redirect } from "next/navigation";
import { Wrench, LifeBuoy, Monitor } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!admin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-extrabold">ليست لديك صلاحية المسؤول</h1>
        <p className="max-w-sm text-sm text-slate-500">هذا الحساب غير مسجّل في جدول المسؤولين (admins).</p>
        <LogoutButton />
      </main>
    );
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Muscat" });
  const [{ count: due }, { count: open }] = await Promise.all([
    supabase.from("devices").select("id", { count: "exact", head: true }).lte("next_maintenance", today),
    supabase.from("tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
  ]);

  return (
    <div>
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2 font-extrabold">
            <Wrench className="h-5 w-5" /> صيانة الأجهزة
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/admin" className="btn-ghost relative">
              <Monitor className="h-4 w-4" /> الأجهزة
              {!!due && (
                <span className="absolute -top-2 -left-2 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs font-bold text-white">
                  {due}
                </span>
              )}
            </Link>
            <Link href="/admin/support" className="btn-ghost relative">
              <LifeBuoy className="h-4 w-4" /> الدعم الفني
              {!!open && (
                <span className="absolute -top-2 -left-2 min-w-5 rounded-full bg-amber-500 px-1.5 text-center text-xs font-bold text-white">
                  {open}
                </span>
              )}
            </Link>
            <LogoutButton />
          </div>
        </div>
      </nav>
      <div className="mx-auto max-w-5xl px-4 py-6">{children}</div>
    </div>
  );
}
