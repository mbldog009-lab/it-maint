"use client";

import { useEffect } from "react";

/** إشعار متصفح مرة في اليوم عند فتح الموقع (إن فعّله المستخدم من صفحة التنبيهات) */
export default function AlertWatcher({ overdue, low }: { overdue: number; low: number }) {
  useEffect(() => {
    try {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      if (overdue + low === 0) return;
      const day = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem("alert_day") === day) return;
      const parts: string[] = [];
      if (overdue) parts.push(`${overdue} جهاز صيانته متأخرة أو مستحقة اليوم`);
      if (low) parts.push(`${low} قطعة مخزونها منخفض`);
      new Notification("تنبيه صيانة الأجهزة", { body: parts.join(" · ") });
      localStorage.setItem("alert_day", day);
    } catch {
      /* يُتجاهل */
    }
  }, [overdue, low]);
  return null;
}
