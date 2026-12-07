import { createClient } from "@/lib/supabase/server";
import ReportsView from "@/components/ReportsView";

export default async function ReportsPage({ searchParams }: { searchParams: { device?: string } }) {
  const supabase = createClient();
  const { data: devices } = await supabase.from("devices").select("id,name").order("name");
  return (
    <ReportsView devices={(devices ?? []) as { id: string; name: string }[]} initialDevice={searchParams.device ?? ""} />
  );
}
