# ربط إرسال كود التحقق إلى البريد الإلكتروني

هذه النسخة ترسل كود OTP الحقيقي إلى البريد عبر SMTP.

## 1) ثبّت الحزم

```bash
npm install
```

## 2) عدّل ملف `.env`

انسخ القيم التالية وضع بريدك الحقيقي:

```env
EMAIL_STRICT_DELIVERY=0
MAIL_SHOW_DEV_OTP=1
MAIL_FROM="Clinic Link <your_email@gmail.com>"
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_REJECT_UNAUTHORIZED=true
```

### مهم مع Gmail

لا تضع كلمة مرور Gmail العادية في `SMTP_PASS`.
استخدم **App Password** من حساب Google بعد تفعيل 2-Step Verification.

## 3) أعد تشغيل المشروع

```bash
npm run dev
```

## 4) افحص الاتصال

افتح:

```text
http://localhost:8080/api/health
```

لازم تشوف:

```json
"email": { "configured": true }
```

ثم افحص SMTP:

```text
http://localhost:8080/api/debug/email
```

إذا رجع `ok: true`، صار الإرسال جاهز.

## 5) أين يرسل الكود؟

تم ربط البريد في:

- تسجيل عيادة جديدة `/register`
- تسجيل دخول OTP
- إعادة تعيين كلمة المرور
- كود تحقق الحجز إذا اخترت email

## 6) ملاحظات التطوير المحلي

إذا لم تضع SMTP أو فشل الإرسال في وضع التطوير، السيرفر سيعرض كود التطوير في الواجهة حتى لا يتوقف الاختبار.

في الإنتاج يفضل:

```env
NODE_ENV=production
EMAIL_STRICT_DELIVERY=1
MAIL_SHOW_DEV_OTP=0
```

حتى لا يظهر الكود في الواجهة أبدًا، وإذا فشل البريد يرجع خطأ واضح.
