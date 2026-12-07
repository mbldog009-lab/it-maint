/** يجلب كل صفوف جدول بدفعات (حدّ Supabase الافتراضي 1000 صف لكل طلب) */
export async function fetchAll(
  supabase: any,
  table: string,
  build?: (q: any) => any
): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase.from(table).select("*").order("id").range(from, from + 999);
    if (build) q = build(q);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}
