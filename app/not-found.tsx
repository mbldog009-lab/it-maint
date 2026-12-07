import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-extrabold">الصفحة غير موجودة</h1>
      <Link href="/admin" className="btn-primary">العودة للوحة التحكم</Link>
    </main>
  );
}
