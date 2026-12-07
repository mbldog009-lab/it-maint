"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import QRCode from "qrcode";

type Dev = { id: string; name: string; device_type: string | null; location: string | null; serial: string | null };

export default function LabelsSheet({ devices }: { devices: Dev[] }) {
  const [base, setBase] = useState("");
  const [q, setQ] = useState("");
  const [imgs, setImgs] = useState<Record<string, string>>({});

  useEffect(() => {
    let b = "";
    try {
      b = localStorage.getItem("qr_base") || "";
    } catch {}
    setBase(b || window.location.origin);
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return devices.filter((d) => !t || [d.name, d.location, d.device_type].some((v) => (v ?? "").toLowerCase().includes(t)));
  }, [devices, q]);

  useEffect(() => {
    if (!base) return;
    let cancelled = false;
    (async () => {
      const root = base.replace(/\/$/, "");
      const out: Record<string, string> = {};
      for (const d of devices) {
        try {
          out[d.id] = await QRCode.toDataURL(`${root}/admin/d/${d.id}`, { width: 260, margin: 1 });
        } catch {
          out[d.id] = "";
        }
      }
      if (!cancelled) setImgs(out);
    })();
    try {
      localStorage.setItem("qr_base", base);
    } catch {}
    return () => {
      cancelled = true;
    };
  }, [base, devices]);

  return (
    <div className="space-y-5">
      <div className="space-y-3 print:hidden">
        <h1 className="text-xl font-extrabold">ملصقات QR للأجهزة</h1>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">عنوان الموقع في الرمز</label>
            <input className="input" dir="ltr" value={base} onChange={(e) => setBase(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">استخدم الرابط الرئيسي الثابت، مثل https://it-maint-app.vercel.app</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">تصفية الأجهزة</label>
            <input className="input" placeholder="اسم الجهاز أو موقعه" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <button className="btn-primary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> طباعة الملصقات ({shown.length})
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3">
        {shown.map((d) => (
          <div key={d.id} className="flex flex-col items-center rounded-xl border border-slate-300 bg-white p-3 text-center">
            {imgs[d.id] ? <img src={imgs[d.id]} alt={d.name} className="h-32 w-32" /> : <div className="h-32 w-32 bg-slate-100" />}
            <div className="mt-1 text-sm font-extrabold">{d.name}</div>
            <div className="text-xs text-slate-600">{[d.device_type, d.location].filter(Boolean).join(" · ")}</div>
            {d.serial && (
              <div dir="ltr" className="text-[10px] text-slate-500">
                {d.serial}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
