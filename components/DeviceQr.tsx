"use client";

import { useEffect, useState } from "react";
import { Copy, Download } from "lucide-react";
import QRCode from "qrcode";

/** رمز QR لجهاز واحد: يفتح صفحة الجهاز (بعد تسجيل الدخول) */
export default function DeviceQr({ id, name }: { id: string; name: string }) {
  const [base, setBase] = useState("");
  const [img, setImg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let b = "";
    try {
      b = localStorage.getItem("qr_base") || "";
    } catch {}
    setBase(b || window.location.origin);
  }, []);

  const url = base ? `${base.replace(/\/$/, "")}/admin/d/${id}` : "";

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { width: 360, margin: 2 })
      .then(setImg)
      .catch(() => setImg(""));
    try {
      localStorage.setItem("qr_base", base);
    } catch {}
  }, [url, base]);

  return (
    <section className="space-y-3 print:hidden">
      <h2 className="text-lg font-bold">رمز QR للجهاز</h2>
      <div className="card flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {img ? (
          <img src={img} alt={`QR ${name}`} className="h-44 w-44 rounded-xl border border-slate-200" />
        ) : (
          <div className="h-44 w-44 rounded-xl bg-slate-100" />
        )}
        <div className="w-full space-y-3">
          <p className="text-sm text-slate-600">
            الصق الملصق على الجهاز، وعند مسحه يفتح سجلّه مباشرة (يطلب تسجيل الدخول أولاً).
          </p>
          <div>
            <label className="mb-1 block text-sm font-medium">عنوان الموقع المستخدم في الرمز</label>
            <input className="input" dir="ltr" value={base} onChange={(e) => setBase(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">
              استخدم الرابط الرئيسي الثابت (مثل https://it-maint-app.vercel.app) حتى لا يتغير الرمز.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {img && (
              <a href={img} download={`qr-${name}.png`} className="btn-primary">
                <Download className="h-4 w-4" /> تحميل PNG
              </a>
            )}
            <button
              className="btn-ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {}
              }}
            >
              <Copy className="h-4 w-4" /> {copied ? "تم النسخ" : "نسخ الرابط"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
