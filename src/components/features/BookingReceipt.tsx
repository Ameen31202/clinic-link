import { useRef } from 'react';
import {
  MapPin, Phone, Mail, Calendar, Clock, User,
  Stethoscope, Building2, Share2, CheckCircle2,
  MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import QRCodeGenerator from '@/components/features/QRCodeGenerator';

interface BookingReceiptProps {
  referenceNumber: string;
  qrToken: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  doctorName: string;
  specialty: string;
  serviceName: string;
  date: string;
  time: string;
  clinicName: string;
  clinicSpecialty: string;
  clinicCity: string;
  clinicPhone: string;
  clinicEmail: string;
  clinicAddress: string;
}

export default function BookingReceipt({
  referenceNumber,
  qrToken,
  patientName,
  patientPhone,
  patientEmail,
  doctorName,
  specialty,
  serviceName,
  date,
  time,
  clinicName,
  clinicSpecialty,
  clinicCity,
  clinicPhone,
  clinicEmail,
  clinicAddress,
}: BookingReceiptProps) {
  const { toast } = useToast();
  const receiptRef = useRef<HTMLDivElement>(null);

  const handleShare = async () => {
    const text = `تأكيد حجز - ${clinicName}\nرقم المرجع: ${referenceNumber}\nالمريض: ${patientName}\nالطبيب: ${doctorName}\nالخدمة: ${serviceName}\nالتاريخ: ${date}\nالوقت: ${time}\nالعنوان: ${clinicAddress}، ${clinicCity}`;
    
    if (navigator.share) {
      try {
        await navigator.share({ title: 'تأكيد الحجز', text });
      } catch {
        navigator.clipboard.writeText(text);
        toast({ title: 'تم النسخ', description: 'تم نسخ بيانات الحجز للمشاركة' });
      }
    } else {
      navigator.clipboard.writeText(text);
      toast({ title: 'تم النسخ', description: 'تم نسخ بيانات الحجز للمشاركة' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Receipt Card */}
      <div ref={receiptRef} className="rounded-2xl border-2 border-primary/20 bg-card overflow-hidden shadow-lg">
        {/* Receipt Header */}
        <div className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] p-6 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-2 left-4 size-20 border-2 border-white rounded-full" />
            <div className="absolute bottom-2 right-4 size-16 border-2 border-white rounded-full" />
          </div>
          <div className="relative z-10">
            <div className="size-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-3 border border-white/30">
              <Building2 className="size-7 text-white" />
            </div>
            <h2 className="text-xl font-bold">{clinicName}</h2>
            <p className="text-sm text-white/80 mt-1">{clinicSpecialty}</p>
            <div className="flex items-center justify-center gap-1 mt-2 text-xs text-white/70">
              <MapPin className="size-3" />
              <span>{clinicCity}، العراق</span>
            </div>
          </div>
        </div>

        {/* Success Banner */}
        <div className="px-6 py-4 bg-green-50 dark:bg-green-900/20 border-b border-green-100 dark:border-green-800 flex items-center justify-center gap-2">
          <CheckCircle2 className="size-5 text-green-600" />
          <span className="font-bold text-green-700 dark:text-green-400">تم تأكيد الحجز بنجاح</span>
        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-5">
          {/* Reference & QR Token */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-primary/5 border border-primary/10">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">رقم المرجع</p>
              <p className="text-lg font-bold text-primary font-mono tracking-wider">{referenceNumber}</p>
            </div>
            <div className="text-left">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">رمز QR</p>
              <p className="text-sm font-semibold font-mono">{qrToken}</p>
            </div>
          </div>

          {/* Patient Info */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wide">
              <User className="size-3" />
              بيانات المريض
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-[10px] text-muted-foreground">الاسم الكامل</p>
                <p className="text-sm font-semibold mt-0.5">{patientName}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-[10px] text-muted-foreground">رقم الجوال</p>
                <p className="text-sm font-semibold mt-0.5 tabular-nums" dir="ltr">{patientPhone}</p>
              </div>
              {patientEmail && (
                <div className="p-3 rounded-lg bg-muted/50 sm:col-span-2">
                  <p className="text-[10px] text-muted-foreground">البريد الإلكتروني</p>
                  <p className="text-sm font-semibold mt-0.5" dir="ltr">{patientEmail}</p>
                </div>
              )}
            </div>
          </div>

          {/* Appointment Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wide">
              <Stethoscope className="size-3" />
              تفاصيل الموعد
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-[10px] text-muted-foreground">الخدمة</p>
                <p className="text-sm font-semibold mt-0.5">{serviceName || '-'}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-[10px] text-muted-foreground">الطبيب</p>
                <p className="text-sm font-semibold mt-0.5">{doctorName || '-'}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-[10px] text-muted-foreground">التخصص</p>
                <p className="text-sm font-semibold mt-0.5">{specialty}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-1">
                  <Calendar className="size-3 text-primary" />
                  <p className="text-[10px] text-muted-foreground">التاريخ</p>
                </div>
                <p className="text-sm font-semibold mt-0.5 tabular-nums">{date}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 sm:col-span-2">
                <div className="flex items-center gap-1">
                  <Clock className="size-3 text-primary" />
                  <p className="text-[10px] text-muted-foreground">الوقت</p>
                </div>
                <p className="text-sm font-semibold mt-0.5 tabular-nums">{time}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-dashed" />

          {/* Clinic Contact */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wide">
              <Building2 className="size-3" />
              بيانات العيادة
            </h3>
            <div className="p-4 rounded-xl border bg-muted/30 space-y-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Building2 className="size-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{clinicName}</p>
                  <p className="text-xs text-muted-foreground">{clinicSpecialty}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {clinicPhone && (
                  <a href={`tel:${clinicPhone}`} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors p-2 rounded-lg hover:bg-primary/5">
                    <Phone className="size-3.5 shrink-0" />
                    <span dir="ltr" className="tabular-nums">{clinicPhone}</span>
                  </a>
                )}
                {clinicEmail && (
                  <a href={`mailto:${clinicEmail}`} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors p-2 rounded-lg hover:bg-primary/5">
                    <Mail className="size-3.5 shrink-0" />
                    <span dir="ltr">{clinicEmail}</span>
                  </a>
                )}
                {clinicPhone && (
                  <a href={`https://wa.me/${clinicPhone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-green-600 transition-colors p-2 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20">
                    <MessageCircle className="size-3.5 shrink-0" />
                    <span>واتساب العيادة</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t">
                <MapPin className="size-3 shrink-0 text-primary" />
                <span>{clinicAddress}، {clinicCity}، العراق</span>
              </div>
            </div>
          </div>

          <div className="border-t border-dashed" />

          {/* QR Code */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-3">أظهر هذا الرمز عند الوصول للعيادة</p>
            <QRCodeGenerator
              data={{
                referenceNumber,
                patientName,
                doctorName,
                specialty,
                serviceName,
                date,
                time,
                clinicName,
                clinicCity,
                clinicAddress,
              }}
            />
          </div>

          {/* Footer Note */}
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <p className="text-[11px] text-amber-700 dark:text-amber-300 text-center leading-relaxed">
              ⚠️ يُرجى الحضور قبل الموعد بـ 10 دقائق. في حال عدم الحضور يُلغى الحجز تلقائيًا بعد 15 دقيقة.
            </p>
          </div>
        </div>

        {/* Receipt Footer */}
        <div className="px-6 py-4 bg-muted/30 border-t text-center">
          <p className="text-[10px] text-muted-foreground">
            تم الإصدار بواسطة منصة <span className="font-semibold text-primary">Clinic Link</span> — {new Date().toLocaleDateString('ar-SA')}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="outline" onClick={handleShare} className="flex-1 gap-2">
          <Share2 className="size-4" />
          مشاركة الإيصال
        </Button>
      </div>
    </div>
  );
}
