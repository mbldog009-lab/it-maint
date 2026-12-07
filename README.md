# نظام صيانة الأجهزة والدعم الفني

أجهزتك + ملاحظات الصيانة لكل جهاز + تذكير بموعد الصيانة القادم + تذاكر دعم فني.
كل شيء للمسؤول (أنت) فقط، ولا يستطيع أي زائر رؤية أو تعديل شيء.

## الإعداد (مشروع جديد تماماً)
1. Supabase: مشروع جديد ← SQL Editor ← الصق محتوى `supabase/schema.sql` ← Run.
2. Authentication ← Users ← Add user (إيميلك وكلمة مرور)، ثم في SQL Editor:
   `insert into public.admins (user_id) select id from auth.users where email = 'ايميلك@example.com';`
3. GitHub: مستودع جديد وارفع ملفات المشروع.
4. Vercel: Import المستودع، وأضف المتغيرين:
   `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` (مفتاح anon/publishable فقط).
5. افتح `رابط-الموقع/admin` وسجّل الدخول.
