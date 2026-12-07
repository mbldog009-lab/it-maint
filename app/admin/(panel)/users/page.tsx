import { requireAdmin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import UsersManager from "@/components/UsersManager";

export default async function UsersPage() {
  await requireAdmin();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data, error } = await supabase.rpc("list_staff");
  return <UsersManager initial={(data ?? []) as any[]} me={user?.id ?? ""} missing={!!error} />;
}
