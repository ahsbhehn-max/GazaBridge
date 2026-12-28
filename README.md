# خطوات تشغيل Gaza Bridge
1. افتح حساب على supabase.com وأنشئ مشروعاً.
2. من SQL Editor الصق محتوى schema.sql كاملاً ثم Run.
3. من Project Settings ثم API انسخ الرابط ومفتاح anon إلى config.js.
4. ارفع المجلد على netlify.com (سحب وإفلات).
5. في Supabase: Authentication ثم URL Configuration، ضع رابط موقعك في Site URL.
6. سجّل حسابك من الموقع وأكده من البريد، ثم نفّذ في SQL Editor (بإيميلك):
   insert into admins select id from auth.users where email='you@example.com';
7. اشترِ الدومين واربطه من Domain settings في Netlify، ثم حدّث Site URL.

قبل الإطلاق: جرّب بعائلة وهمية من حساب ثانٍ. فعّل التحقق بخطوتين على حساباتك.
بريد Supabase المجاني محدود العدد، فاربط خدمة SMTP قبل فتح التسجيل.
