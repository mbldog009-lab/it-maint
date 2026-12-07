import { createClient } from "@/lib/supabase/server";
import type { Device, Part, Ticket } from "@/lib/types";
import AlertsView from "@/components/AlertsView";

export default async function AlertsPage() {
  const supabase = createClient();
  const [{ data: devices }, { data: parts }, { data: tickets }] = await Promise.all([
    supabase.from("devices").select("*").order("next_maintenance", { nullsFirst: false }),
    supabase.from("parts").select("*"),
    supabase.from("tickets").select("*").neq("status", "resolved").order("created_at", { ascending: false }),
  ]);
  return (
    <AlertsView
      devices={(devices ?? []) as Device[]}
      parts={(parts ?? []) as Part[]}
      tickets={(tickets ?? []) as Ticket[]}
    />
  );
}
