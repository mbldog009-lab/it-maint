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
