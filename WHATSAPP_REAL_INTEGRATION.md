# WhatsApp Real Integration - Clinic Link

هذه المرحلة تربط إشعارات واتساب فعليًا مع مزود خارجي بدل التسجيل الوهمي فقط.

## المزوّدات المدعومة

1. **Meta Cloud API**
   - رقم الواتساب: رقم الحساب الظاهر للمرضى.
   - Instance ID: `Phone Number ID` من Meta.
   - API Key: Access Token من Meta.

2. **Twilio WhatsApp**
   - رقم الواتساب: Twilio WhatsApp Sender مثل `whatsapp:+14155238886` أو رقمك المفعل.
   - Instance ID: Account SID.
   - API Key: Auth Token.

3. **UltraMsg**
   - رقم الواتساب: رقم الحساب.
   - Instance ID: مثل `instance1150`.
   - API Key: Token.

4. **WATI**
   - رقم الواتساب: رقم الحساب.
   - Instance ID: API Base URL من لوحة WATI.
   - API Key: Bearer Token.

## ما تم ربطه

- إرسال رسالة اختبارية حقيقية من صفحة إعدادات واتساب.
- إرسال OTP الحجز عبر واتساب إذا اختار المريض واتساب.
- إرسال تأكيد الحجز تلقائيًا بعد إنشاء الموعد.
- جدولة تذكير قبل 24 ساعة وقبل ساعتين.
- إرسال إشعار إلغاء الموعد.
- إرسال إشعار استدعاء الدور من الطابور.
- Worker داخلي يرسل الرسائل المجدولة كل دقيقة.
- Webhook لاستقبال حالات التسليم من Meta Cloud API.
- حفظ API Key مشفرًا وعدم إظهاره للواجهة.
- تسجيل كل الرسائل في `notification_logs` مع ردّ المزوّد.

## ترقية قاعدة البيانات

إذا كانت القاعدة موجودة سابقًا، شغل:

```sql
source database/whatsapp_real_integration_upgrade.sql;
```

أو افتح الملف في MySQL Workbench وشغله.

## إعدادات `.env`

```env
PUBLIC_APP_URL=http://localhost:8080
WHATSAPP_META_VERSION=v22.0
WHATSAPP_PROVIDER_TIMEOUT_MS=15000
WHATSAPP_MAX_ATTEMPTS=3
WHATSAPP_WORKER_ENABLED=1
WHATSAPP_WORKER_INTERVAL_MS=60000
WHATSAPP_WORKER_BATCH=25
WHATSAPP_WEBHOOK_VERIFY_TOKEN=change-this-webhook-token
```

## اختبار سريع

1. افتح لوحة العيادة.
2. ادخل إلى إشعارات الواتساب.
3. اختر المزود.
4. أدخل بيانات الاتصال.
5. اضغط حفظ.
6. أدخل رقمك بصيغة دولية مثل `+9647xxxxxxxxx`.
7. اضغط إرسال اختبار.

إذا فشل الإرسال ستجد السبب في نفس الصفحة، وأيضًا داخل جدول `notification_logs.error_message`.

## ملاحظة مهمة

Meta و WATI قد يتطلبان قوالب WhatsApp معتمدة للرسائل التي تقع خارج نافذة 24 ساعة. الرسائل النصية المباشرة تعمل فقط حسب سياسة المزود ونوع الجلسة.
