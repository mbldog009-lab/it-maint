import { createClient } from "@/lib/supabase/server";
import StatsView from "@/components/StatsView";

export default async function StatsPage() {
  const supabase = createClient();
  const { data: devices } = await supabase.from("devices").select("id,name");
  return <StatsView devices={(devices ?? []) as { id: string; name: string }[]} />;
}
