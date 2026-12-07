import { createClient } from "@/lib/supabase/server";
import type { Part } from "@/lib/types";
import PartsBoard from "@/components/PartsBoard";

export default async function PartsPage() {
  const supabase = createClient();
  const [{ data: parts, error }, { data: devices }] = await Promise.all([
    supabase.from("parts").select("*").order("name"),
    supabase.from("devices").select("id,name").order("name"),
  ]);
  return (
    <PartsBoard
      initial={(parts ?? []) as Part[]}
      devices={(devices ?? []) as { id: string; name: string }[]}
      missingTable={!!error}
    />
  );
}
