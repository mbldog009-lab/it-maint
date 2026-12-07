import Link from "next/link";
import { redirect } from "next/navigation";
import { Wrench, LifeBuoy, Monitor, Boxes, FileText, BarChart3, Bell, QrCode, Users, Database } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/LogoutButton";
import { RoleProvider } from "@/components/RoleProvider";
import AlertWatcher from "@/components/AlertWatcher";
import { isLow } from "@/lib/types";
import { ROLE_LABEL, type Role } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  // الدور (إن لم تُشغَّل ترقية الأدوار بعد يُعامَل الحساب كمدير)
  let admin: any = null;
  const withRole = await supabase.from("admins").select("user_id, role").eq("user_id", user.id).maybeSingle();
  if (withRole.error) {
    const plain = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    admin = plain.data ? { user_id: plain.data.user_id, role: "admin" } : null;
  } else {
    admin = withRole.data;
  }

  if (!admin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-extrabold">ليست لديك صلاحية الدخول</h1>
        <p className="max-w-sm text-sm text-slate-500">هذا الحساب غير مسجّل ضمن مستخدمي النظام. اطلب من المدير إضافته.</p>
        <LogoutButton />
      </main>
    );
  }
  const role = (admin.role ?? "admin") as Role;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Muscat" });
  const [dueRes, openRes, partsRes] = await Promise.all([
    supabase.from("devices").select("id", { count: "exact", head: true }).lte("next_maintenance", today),
    supabase.from("tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
    supabase.from("parts").select("quantity,min_quantity"),
  ]);
  const due = dueRes.count ?? 0;
  const open = openRes.count ?? 0;
  const low = ((partsRes.data ?? []) as any[]).filter((p) => isLow(p)).length;

  const link = "btn-ghost relative";
  const badge = (n: number, color: string) =>
    n > 0 ? (
      <span className={`absolute -top-2 -left-2 min-w-5 rounded-full px-1.5 text-center text-xs font-bold text-white ${color}`}>
        {n}
      </span>
    ) : null;

  return (
    <RoleProvider role={role}>
      <AlertWatcher overdue={due} low={low} />
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Link href="/admin" className="flex items-center gap-2 font-extrabold">
              <Wrench className="h-5 w-5" /> صيانة الأجهزة
            </Link>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 sm:inline">
                {ROLE_LABEL[role]}
              </span>
              <LogoutButton />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin" className={link}>
              <Monitor className="h-4 w-4" /> الأجهزة {badge(due, "bg-red-600")}
            </Link>
            <Link href="/admin/support" className={link}>
              <LifeBuoy className="h-4 w-4" /> الدعم الفني {badge(open, "bg-amber-500")}
            </Link>
            <Link href="/admin/parts" className={link}>
              <Boxes className="h-4 w-4" /> قطع الغيار {badge(low, "bg-red-600")}
            </Link>
            <Link href="/admin/alerts" className={link}>
              <Bell className="h-4 w-4" /> التنبيهات
            </Link>
            <Link href="/admin/reports" className={link}>
              <FileText className="h-4 w-4" /> التقارير
            </Link>
            <Link href="/admin/stats" className={link}>
              <BarChart3 className="h-4 w-4" /> الإحصائيات
            </Link>
            <Link href="/admin/labels" className={link}>
              <QrCode className="h-4 w-4" /> ملصقات QR
            </Link>
            {role === "admin" && (
              <>
                <Link href="/admin/users" className={link}>
                  <Users className="h-4 w-4" /> المستخدمون
                </Link>
                <Link href="/admin/backup" className={link}>
                  <Database className="h-4 w-4" /> نسخ احتياطي
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
      <div className="mx-auto max-w-5xl px-4 py-6">{children}</div>
    </RoleProvider>
  );
}
