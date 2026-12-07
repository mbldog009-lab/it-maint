import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** يمنع غير المدير من فتح الصفحة (المستخدمون، النسخ الاحتياطي) */
export async function requireAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.from("admins").select("role").eq("user_id", user.id).maybeSingle();
  if ((data as any)?.role !== "admin") redirect("/admin");
}
