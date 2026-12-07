import { requireAdmin } from "@/lib/guard";
import BackupPanel from "@/components/BackupPanel";

export default async function BackupPage() {
  await requireAdmin();
  return <BackupPanel />;
}
