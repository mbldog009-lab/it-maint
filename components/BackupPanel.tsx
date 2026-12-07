"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fetchAll } from "@/lib/fetchAll";
import { todayStr } from "@/lib/dates";

const FORMAT = "it-maint-backup";
const TABLES = ["devices", "parts", "maintenance_logs", "tickets", "part_movements"] as const;
const RESTORE_ORDER = ["devices", "parts", "maintenance_logs", "tickets"] as const;

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function toCsv(rows: any[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n");
}

export default function BackupPanel() {
  const supabase = createClient();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  async function backupJson() {
    setBusy("json");
    setMsg("");
    try {
      const tables: Record<string, any[]> = {};
      for (const t of TABLES) {
        try {
          tables[t] = await fetchAll(supabase, t);
        } catch {
          tables[t] = [];
        }
      }
      const payload = { format: FORMAT, version: 1, created_at: new Date().toISOString(), tables };
      download(`backup-${todayStr()}.json`, JSON.stringify(payload), "application/json");
      setMsg(
        `تم تنزيل النسخة: ${Object.entries(tables)
          .map(([k, v]) => `${k} (${v.length})`)
          .join("، ")}`
      );
    } catch (e: any) {
      setMsg("تعذر إنشاء النسخة: " + (e?.message ?? ""));
    }
    setBusy("");
  }

  async function exportCsv(table: string, name: string) {
    setBusy(table);
    setMsg("");
    try {
      const rows = await fetchAll(supabase, table);
      if (rows.length === 0) setMsg("لا توجد بيانات للتصدير.");
      else download(`${name}-${todayStr()}.csv`, toCsv(rows), "text/csv;charset=utf-8");
    } catch (e: any) {
      setMsg("تعذر التصدير: " + (e?.message ?? ""));
    }
    setBusy("");
  }

  async function restore(file: File) {
    setMsg("");
    let parsed: any;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return setMsg("الملف ليس نسخة احتياطية صالحة.");
    }
    if (parsed?.format !== FORMAT || !parsed.tables) return setMsg("الملف ليس نسخة احتياطية من هذا النظام.");
    const counts = RESTORE_ORDER.map((t) => `${t}: ${parsed.tables[t]?.length ?? 0}`).join("، ");
    if (
      !confirm(
        `استرجاع النسخة المؤرخة ${String(parsed.created_at).slice(0, 10)}؟\n${counts}\n\nتُحدَّث السجلات الموجودة بنفس المعرّف وتُضاف المفقودة. لا يُحذف شيء.`
      )
    )
      return;
    setBusy("restore");
    try {
      for (const t of RESTORE_ORDER) {
        const rows: any[] = parsed.tables[t] ?? [];
        for (let i = 0; i < rows.length; i += 200) {
          const { error } = await supabase.from(t).upsert(rows.slice(i, i + 200), { onConflict: "id" });
          if (error) throw new Error(`${t}: ${error.message}`);
        }
      }
      setMsg("تم الاسترجاع بنجاح. (سجل حركات قطع الغيار لا يُسترجع، وتبقى الكميات كما في النسخة.)");
    } catch (e: any) {
      setMsg("توقف الاسترجاع: " + (e?.message ?? ""));
    }
    setBusy("");
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold">النسخ الاحتياطي</h1>

      <div className="card space-y-3">
        <h2 className="font-bold">نسخة كاملة</h2>
        <p className="text-sm text-slate-600">
          تنزّل كل الأجهزة والملاحظات والتذاكر وقطع الغيار في ملف واحد. احتفظ بها في مكان آمن (جهازك أو درايف)، ويُفضَّل
          تنزيل نسخة كل أسبوع أو شهر.
        </p>
        <button className="btn-primary" onClick={backupJson} disabled={!!busy}>
          <Download className="h-4 w-4" /> {busy === "json" ? "جارٍ التجهيز…" : "تنزيل نسخة كاملة (JSON)"}
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold">تصدير لإكسل (CSV)</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => exportCsv("devices", "devices")} disabled={!!busy}>
            <FileSpreadsheet className="h-4 w-4" /> الأجهزة
          </button>
          <button className="btn-ghost" onClick={() => exportCsv("maintenance_logs", "maintenance-logs")} disabled={!!busy}>
            <FileSpreadsheet className="h-4 w-4" /> سجل الصيانة
          </button>
          <button className="btn-ghost" onClick={() => exportCsv("tickets", "tickets")} disabled={!!busy}>
            <FileSpreadsheet className="h-4 w-4" /> التذاكر
          </button>
          <button className="btn-ghost" onClick={() => exportCsv("parts", "parts")} disabled={!!busy}>
            <FileSpreadsheet className="h-4 w-4" /> قطع الغيار
          </button>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold">استرجاع من نسخة</h2>
        <p className="text-sm text-slate-600">
          يعيد الأجهزة والملاحظات والتذاكر وقطع الغيار من ملف JSON سبق تنزيله. لا يحذف أي شيء موجود.
        </p>
        <label className="btn-ghost w-fit cursor-pointer">
          <Upload className="h-4 w-4" /> {busy === "restore" ? "جارٍ الاسترجاع…" : "اختيار ملف النسخة"}
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            disabled={!!busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) restore(f);
            }}
          />
        </label>
      </div>

      {msg && <p className="card text-sm">{msg}</p>}
    </div>
  );
}
