export type Device = {
  id: string;
  name: string;
  device_type: string | null;
  location: string | null;
  serial: string | null;
  notes: string | null;
  interval_days: number | null;
  last_maintenance: string | null;
  next_maintenance: string | null;
  created_at: string;
};

export type LogKind = "maintenance" | "repair" | "note";
export const KIND_LABEL: Record<LogKind, string> = {
  maintenance: "صيانة دورية",
  repair: "إصلاح / عطل",
  note: "ملاحظة",
};

export type MaintLog = {
  id: string;
  device_id: string;
  kind: LogKind;
  note: string;
  performed_at: string;
  created_at: string;
};

export type Priority = "low" | "medium" | "high";
export type TicketStatus = "open" | "in_progress" | "resolved";
export const PRIORITY_LABEL: Record<Priority, string> = { low: "منخفضة", medium: "متوسطة", high: "عالية" };
export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  open: "مفتوحة",
  in_progress: "قيد المعالجة",
  resolved: "تم الحل",
};

export type Ticket = {
  id: string;
  device_id: string | null;
  title: string;
  description: string | null;
  reporter: string | null;
  priority: Priority;
  status: TicketStatus;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
};

export type Part = {
  id: string;
  name: string;
  part_no: string | null;
  category: string | null;
  quantity: number;
  min_quantity: number;
  location: string | null;
  unit_cost: number | null;
  notes: string | null;
  created_at: string;
};

export type PartMovement = {
  id: string;
  part_id: string;
  change: number;
  reason: string | null;
  device_id: string | null;
  created_at: string;
  devices?: { name: string } | null;
};

/** المخزون منخفض إذا حُدّد حدّ أدنى وبلغته الكمية أو نزلت عنه */
export function isLow(p: { quantity: number; min_quantity: number }): boolean {
  return p.min_quantity > 0 && p.quantity <= p.min_quantity;
}
