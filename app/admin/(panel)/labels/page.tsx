import { createClient } from "@/lib/supabase/server";
import LabelsSheet from "@/components/LabelsSheet";

export default async function LabelsPage() {
  const supabase = createClient();
  const { data } = await supabase.from("devices").select("id,name,device_type,location,serial").order("name");
  return <LabelsSheet devices={(data ?? []) as any[]} />;
}
