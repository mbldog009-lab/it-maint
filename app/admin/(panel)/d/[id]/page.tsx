import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Device, MaintLog, Ticket } from "@/lib/types";
import DeviceDetail from "@/components/DeviceDetail";

export default async function DevicePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: device } = await supabase.from("devices").select("*").eq("id", params.id).maybeSingle();
  if (!device) notFound();
  const [{ data: logs }, { data: tickets }] = await Promise.all([
    supabase
      .from("maintenance_logs")
      .select("*")
      .eq("device_id", params.id)
      .order("performed_at", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("tickets").select("*").eq("device_id", params.id).order("created_at", { ascending: false }),
  ]);
  return (
    <DeviceDetail
      device={device as Device}
      initialLogs={(logs ?? []) as MaintLog[]}
      initialTickets={(tickets ?? []) as Ticket[]}
    />
  );
}
