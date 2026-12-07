import { createClient } from "@/lib/supabase/server";
import type { Ticket } from "@/lib/types";
import SupportBoard from "@/components/SupportBoard";

export default async function SupportPage() {
  const supabase = createClient();
  const [{ data: tickets }, { data: devices }] = await Promise.all([
    supabase.from("tickets").select("*").order("created_at", { ascending: false }),
    supabase.from("devices").select("id,name").order("name"),
  ]);
  return (
    <SupportBoard
      initial={(tickets ?? []) as Ticket[]}
      devices={(devices ?? []) as { id: string; name: string }[]}
    />
  );
}
