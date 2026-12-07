import { createClient } from "@/lib/supabase/server";
import type { Device } from "@/lib/types";
import DeviceDashboard from "@/components/DeviceDashboard";

export default async function AdminPage() {
  const supabase = createClient();
  const [{ data: devices }, { count: open }] = await Promise.all([
    supabase.from("devices").select("*").order("name"),
    supabase.from("tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
  ]);
  return <DeviceDashboard initial={(devices ?? []) as Device[]} openTickets={open ?? 0} />;
}
