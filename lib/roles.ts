export type Role = "admin" | "technician" | "viewer";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "مدير",
  technician: "فني",
  viewer: "مشاهد فقط",
};

export const ROLE_HINT: Record<Role, string> = {
  admin: "كل الصلاحيات: تعديل وحذف وإدارة المستخدمين والنسخ الاحتياطي",
  technician: "يضيف ويعدّل الأجهزة والملاحظات والتذاكر والقطع، دون حذف",
  viewer: "يشاهد فقط دون أي تعديل",
};
