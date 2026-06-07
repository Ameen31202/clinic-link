# Security Upgrade - Clinic Link

هذه النسخة تضيف مرحلة الأمان الأولى قبل الاستخدام التجاري.

## ما تم إضافته

- جلسات أقوى محفوظة في MySQL داخل `user_sessions` مع:
  - token hash بدل تخزين التوكن نفسه
  - مدة صلاحية قابلة للتعديل
  - IP / User-Agent / fingerprint
  - `last_seen_at`
  - إبطال الجلسة عند تسجيل الخروج
- حماية API endpoints:
  - صلاحيات عيادة عبر `clinic_members` ومالك العيادة
  - صلاحيات أدمن عبر `global_role = admin/super_admin`
  - منع تعديل بيانات عيادة لا يملكها المستخدم
- Rate limiting:
  - تسجيل الدخول
  - إرسال OTP
  - رفع الصور
  - API عام
- كلمات المرور:
  - hashing قوي باستخدام `scrypt` من Node.js
  - دعم hash القديم الموجود مسبقًا
  - سياسة كلمة مرور: 8 أحرف على الأقل + حروف + أرقام
- OTP:
  - عداد محاولات
  - انتهاء صلاحية
  - تعطيل OTP الثابت تلقائيًا في production
- رفع الصور:
  - يتطلب تسجيل دخول
  - أنواع مسموحة فقط: PNG/JPG/WEBP/GIF
  - حد حجم افتراضي 3MB
  - أسماء ملفات عشوائية آمنة
- WhatsApp API key:
  - لا يرجع للواجهة بعد الحفظ
  - يخزن مشفرًا في MySQL باستخدام AES-256-GCM
- Security headers:
  - X-Content-Type-Options
  - X-Frame-Options
  - Referrer-Policy
  - Permissions-Policy
  - HSTS في production
- Error handling:
  - منع الشاشة البيضاء بسبب أخطاء async في Express
  - إخفاء stack trace في production

## إعدادات مهمة في .env

```env
APP_SECRET=change-this-long-random-secret
APP_ENCRYPTION_KEY=change-this-long-random-encryption-key
SESSION_DAYS=30
MAX_UPLOAD_BYTES=3145728
RATE_LIMIT_API_PER_MINUTE=240
RATE_LIMIT_AUTH_PER_15_MIN=10
RATE_LIMIT_OTP_PER_HOUR=5
RATE_LIMIT_UPLOAD_PER_HOUR=20
```

## Production

عند النشر الحقيقي:

```env
NODE_ENV=production
DEMO_OTP_CODE=
APP_SECRET=ضع_قيمة_عشوائية_طويلة
APP_ENCRYPTION_KEY=ضع_قيمة_عشوائية_طويلة_وثابتة
TRUST_PROXY=1
```

مهم جدًا: لا تغير `APP_ENCRYPTION_KEY` بعد حفظ مفاتيح WhatsApp لأن تغييرها يمنع فك تشفير الأسرار القديمة.

## قاعدة البيانات

السيرفر يطبق ترقية جدول `user_sessions` تلقائيًا عند التشغيل. ويمكنك أيضًا تشغيل:

```sql
source database/security_upgrade.sql;
```
