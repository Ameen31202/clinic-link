# Clinic Link

Clinic Link هو تطبيق حجز عيادات متكامل مع لوحة تحكم وإدارة، يشمل واجهة React أمامية وخادم Express خلفي يعتمد على MySQL.

## الميزات الرئيسية

- واجهة مستخدم متقدمة باستخدام React، Vite، TypeScript، Tailwind CSS، وshadcn-ui.
- لوحة تحكم إدارة عيادات، أطباء، حجوزات، واشتراكات.
- تكامل MySQL مع API Express.
- حماية وإعدادات أمان أساسية مع `CORS`, `securityHeaders`, و`rateLimit`.
- دعم وظائف البريد الإلكتروني وال OTP، والوصول إلى القنوات مثل WhatsApp.

## بنية المشروع

- `src/` - تطبيق React.
- `server/` - خادم Express وواجهات API.
- `database/` - سكربتات وقواعد بيانات SQL.
- `public/` - أصول عامة.

## التشغيل المحلي

1. ثبت الحزم:

```sh
npm install
```

2. أنشئ ملف البيئة `.env` في جذر المشروع أو استخدم الإعدادات المناسبة.

3. شغّل التطبيق الكامل:

```sh
npm run dev
```

4. افتح واجهة المستخدم على:

```txt
http://localhost:5173
```

وواجهة API على:

```txt
http://localhost:4000
```

## أوامر npm

- `npm run dev` - تشغيل خادم الواجهة و API في وقت واحد.
- `npm run dev:client` - تشغيل فقط الواجهة الأمامية.
- `npm run dev:server` - تشغيل فقط خادم Express.
- `npm run build` - بناء الواجهة الأمامية.
- `npm run preview` - معاينة النسخة المبنية.
- `npm run lint` - فحص الكود باستخدام ESLint.
- `npm run lint:fix` - إصلاح المشاكل القابلة للتصحيح تلقائيًا.
- `npm run type-check` - فحص TypeScript بدون إنشاء ملفات.
- `npm run check` - فحص متكامل للـ lint وTypeScript.
- `npm run test` - تشغيل جميع اختبارات Vitest مرة واحدة.
- `npm run test:watch` - تشغيل Vitest في وضع المراقبة.
- `npm run test:coverage` - تشغيل جميع الاختبارات مع توليد تقرير التغطية.

## إعدادات متغيرة

يمكن ضبط المتغيرات التالية في البيئة:

- `API_PORT` - منفذ خادم API (افتراضي 4000).
- `CLIENT_ORIGIN` - أصول مسموح بها في CORS.
- `TRUST_PROXY` - تفعيل دعم proxy في Express.
- `WHATSAPP_WORKER_ENABLED` - تفعيل/تعطيل عامل إشعارات واتساب.
- `WHATSAPP_WORKER_INTERVAL_MS` - تردد عامل واتساب.
- `JSON_BODY_LIMIT` - حد حجم جسم الطلب.

## وثائق إضافية

- `MYSQL_CONNECTION_GUIDE.md` - إعداد قاعدة بيانات MySQL.
- `EMAIL_OTP_SETUP.md` - إعداد نظام OTP عبر البريد.
- `WHATSAPP_REAL_INTEGRATION.md` - تكامل واتساب.
- `SECURITY_UPGRADE.md` - ملاحظات تحسينات الأمان.

## ملاحظات جودة

تم تحسين إعدادات TypeScript و ESLint لتقديم فحص أفضل وسهولة صيانة أعلى. يمكن تطوير اختبارات وحدات إضافية في المستقبل لتحسين الاستقرار.
