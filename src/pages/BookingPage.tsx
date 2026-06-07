import { useState, useMemo, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, Stethoscope, CalendarDays, ClipboardList,
  CheckCircle2, Star, Clock, User, ShieldCheck,
  Smartphone, MessageCircle, Mail, RefreshCw, KeyRound, Loader2, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import Breadcrumb from '@/components/features/Breadcrumb';
import PhoneInput from '@/components/features/PhoneInput';
import { usePhoneInput } from '@/hooks/usePhoneInput';
import BookingReceipt from '@/components/features/BookingReceipt';
import { clinicService, type Clinic, type DbDoctor, type DbService } from '@/lib/clinicService';
import { apiPost } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

const DAYS_AR: Record<string, string> = {
  sunday: 'الأحد',
  monday: 'الاثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
  saturday: 'السبت',
};

function getDayName(date: Date): string {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return days[date.getDay()];
}

function generateTimeSlots(start: string, end: string, duration = 30): string[] {
  const slots: string[] = [];
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let currentMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  while (currentMin + duration <= endMin) {
    const h = Math.floor(currentMin / 60);
    const m = currentMin % 60;
    slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    currentMin += duration;
  }
  return slots;
}

function getNext7Days(): { date: string; dayName: string; label: string }[] {
  const days: { date: string; dayName: string; label: string }[] = [];
  const today = new Date();
  for (let i = 1; i <= 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = getDayName(d);
    const label = `${DAYS_AR[dayName]} ${d.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}`;
    days.push({ date: dateStr, dayName, label });
  }
  return days;
}

const stepIcons = [Stethoscope, CalendarDays, ClipboardList, ShieldCheck, CheckCircle2];

interface BookingState {
  step: number;
  selectedService: DbService | null;
  selectedDoctor: DbDoctor | null;
  selectedDate: string;
  selectedTime: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  confirmed: boolean;
  referenceNumber: string;
  qrToken: string;
  otpSent: boolean;
  otpVerified: boolean;
  otpMethod: 'phone' | 'whatsapp' | 'email';
}

export default function BookingPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();

  // Clinic data
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [services, setServices] = useState<DbService[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Booking state
  const [booking, setBooking] = useState<BookingState>({
    step: 1,
    selectedService: null,
    selectedDoctor: null,
    selectedDate: '',
    selectedTime: '',
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    confirmed: false,
    referenceNumber: '',
    qrToken: '',
    otpSent: false,
    otpVerified: false,
    otpMethod: 'email',
  });

  // Form inputs
  const [nameInput, setNameInput] = useState('');
  const phoneInput = usePhoneInput();
  const [emailInput, setEmailInput] = useState('');

  // OTP state
  const [otpInputs, setOtpInputs] = useState(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [verificationId, setVerificationId] = useState('');

  const steps = [
    { id: 1, label: 'الخدمة' },
    { id: 2, label: 'الموعد' },
    { id: 3, label: 'البيانات' },
    { id: 4, label: 'التحقق' },
    { id: 5, label: 'الإيصال' },
  ];

  // Load clinic data
  useEffect(() => {
    if (slug) loadClinicData(slug);
  }, [slug]);

  const loadClinicData = async (clinicId: string) => {
    setPageLoading(true);
    try {
      const clinicData = await clinicService.getClinicById(clinicId);
      if (!clinicData) {
        setPageLoading(false);
        return;
      }
      setClinic(clinicData);

      const [docsData, svcsData] = await Promise.all([
        clinicService.getDoctors(clinicData.id),
        clinicService.getServices(clinicData.id),
      ]);
      setDoctors(docsData.filter(d => d.status !== 'frozen'));
      setServices(svcsData.filter(s => s.is_active));
    } catch (err) {
      console.error('Error loading clinic data:', err);
    } finally {
      setPageLoading(false);
    }
  };

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const next7Days = useMemo(() => getNext7Days(), []);

  // Doctors for selected service
  const availableDoctors = useMemo(() => {
    if (!booking.selectedService) return doctors;
    // Show all doctors since we don't filter by service assignment yet
    return doctors;
  }, [booking.selectedService, doctors]);

  const setStep = (step: number) => setBooking(prev => ({ ...prev, step }));

  const selectService = (service: DbService) => {
    setBooking(prev => ({ ...prev, selectedService: service, step: 2 }));
  };

  const selectSlot = (doctor: DbDoctor, date: string, time: string) => {
    setBooking(prev => ({ ...prev, selectedDoctor: doctor, selectedDate: date, selectedTime: time, step: 3 }));
  };

  const setPatientInfo = (name: string, phone: string, email: string) => {
    setBooking(prev => ({ ...prev, patientName: name, patientPhone: phone, patientEmail: email, step: 4 }));
  };

  const handleSendOtp = async (method: 'phone' | 'whatsapp' | 'email') => {
    if (!clinic) return;
    setOtpError('');
    const dest = method === 'email' ? booking.patientEmail : booking.patientPhone;
    try {
      const result = await apiPost<{ verificationId: string; sent: boolean; demo_otp?: string; reused?: boolean; retryAfterSeconds?: number }>(`/clinics/${encodeURIComponent(clinic.id)}/booking-otp`, {
        method,
        phone: booking.patientPhone,
        email: booking.patientEmail,
        patient_name: booking.patientName,
      });
      setVerificationId(result.verificationId);
      setBooking(prev => ({ ...prev, otpSent: true, otpMethod: method }));
      setCountdown(result.retryAfterSeconds || 60);
      setOtpInputs(['', '', '', '', '', '']);
      toast({
        title: result.reused ? 'تم إرسال كود سابقًا' : 'تم إرسال كود التحقق',
        description: `${result.reused ? 'استخدم آخر كود تم إرساله' : 'تم إرسال رمز التحقق'} ${method === 'phone' ? 'عبر SMS' : method === 'whatsapp' ? 'عبر واتساب' : 'للبريد'} إلى ${dest}${result.demo_otp ? ` — كود التطوير: ${result.demo_otp}` : ''}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'فشل إرسال رمز التحقق';
      setOtpError(message);
      toast({ variant: 'destructive', title: 'فشل الإرسال', description: message });
    }
  };

  const handleOtpInput = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    if (value && !/^\d$/.test(value)) return;
    const newInputs = [...otpInputs];
    newInputs[index] = value;
    setOtpInputs(newInputs);
    setOtpError('');
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpInputs[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpInputs(pasted.split(''));
    }
  };

  const handleVerifyOtp = async () => {
    const code = otpInputs.join('');
    if (code.length !== 6) {
      setOtpError('أدخل الرمز المكوّن من 6 أرقام كاملًا');
      return;
    }
    if (!clinic || !slug) return;
    if (!verificationId) {
      setOtpError('أرسل رمز التحقق أولاً');
      return;
    }

    setIsVerifying(true);
    try {
      await apiPost(`/clinics/${encodeURIComponent(clinic.id)}/booking-otp/verify`, { verificationId, code });

      setSaving(true);
      const refNumber = `CL-${Date.now().toString(36).toUpperCase()}`;
      const qrToken = `QR-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const datetime = `${booking.selectedDate}T${booking.selectedTime}:00`;

      await clinicService.addAppointment({
        clinic_id: clinic.id,
        patient_name: booking.patientName,
        patient_phone: booking.patientPhone,
        patient_email: booking.patientEmail || null,
        service_id: booking.selectedService?.id || null,
        doctor_id: booking.selectedDoctor?.id || null,
        datetime,
        status: 'confirmed',
        qr_token: qrToken,
        reference_number: refNumber,
        notes: null,
      });

      setBooking(prev => ({
        ...prev,
        confirmed: true,
        referenceNumber: refNumber,
        qrToken,
        otpVerified: true,
        step: 5,
      }));

      toast({ title: 'تم تأكيد الحجز', description: 'تم حفظ موعدك بنجاح وإصدار الإيصال' });
    } catch (err: unknown) {
      console.error('Error verifying OTP or saving appointment:', err);
      const message = getErrorMessage(err, 'فشل التحقق أو حفظ الحجز. حاول مرة أخرى.');
      setOtpError(message);
      toast({ variant: 'destructive', title: 'خطأ', description: message });
    } finally {
      setSaving(false);
      setIsVerifying(false);
    }
  };

  const handleResendOtp = () => {
    if (countdown > 0) return;
    handleSendOtp(booking.otpMethod);
  };

  const resetBooking = () => {
    setBooking({
      step: 1,
      selectedService: null,
      selectedDoctor: null,
      selectedDate: '',
      selectedTime: '',
      patientName: '',
      patientPhone: '',
      patientEmail: '',
      confirmed: false,
      referenceNumber: '',
      qrToken: '',
      otpSent: false,
      otpVerified: false,
      otpMethod: 'email',
    });
    setNameInput('');
    setEmailInput('');
    setOtpInputs(['', '', '', '', '', '']);
    setOtpError('');
    setVerificationId('');
  };

  // Loading state
  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="size-10 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground">جارِ تحميل بيانات الحجز...</p>
        </div>
      </div>
    );
  }

  // Clinic not found
  if (!clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md">
          <div className="size-20 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Building2 className="size-9 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold">العيادة غير موجودة</h1>
          <p className="text-muted-foreground">تأكد من الرابط أو عد إلى الصفحة الرئيسية</p>
          <Link to="/">
            <Button>العودة للرئيسية</Button>
          </Link>
        </div>
      </div>
    );
  }

  const logoUrl = clinic.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinic.name)}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30" dir="rtl">
      {/* Clinic Mini Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <Link to={`/clinic/${clinic.id}`} className="flex items-center gap-3">
              <img src={logoUrl} alt={clinic.name} className="size-9 rounded-lg object-cover border" />
              <div>
                <span className="font-bold text-sm block leading-none">{clinic.name}</span>
                <span className="text-[10px] text-muted-foreground">{clinic.specialty}</span>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Link to="/"><Button variant="ghost" size="sm" className="text-xs">الرئيسية</Button></Link>
              <Link to={`/clinic/${clinic.id}`}>
                <Button variant="outline" size="sm" className="text-xs gap-1">
                  <ArrowRight className="size-3" />العودة للعيادة
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Breadcrumb
            items={[
              { label: 'الرئيسية', href: '/' },
              { label: clinic.name, href: `/clinic/${clinic.id}` },
              { label: 'حجز موعد' },
            ]}
          />
        </div>

        {/* Stepper */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto pb-2">
            {steps.map((s, i) => {
              const Icon = stepIcons[i];
              const isActive = booking.step === s.id;
              const isComplete = booking.step > s.id;
              return (
                <div key={s.id} className="flex items-center gap-1 sm:gap-2">
                  <div className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isActive ? 'bg-primary text-white' :
                    isComplete ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    <Icon className="size-3.5" />
                    <span className="hidden sm:inline">{s.label}</span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`w-4 sm:w-8 h-0.5 rounded ${isComplete ? 'bg-green-400' : 'bg-border'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="max-w-3xl mx-auto">
          {/* Step 1: Service Selection */}
          {booking.step === 1 && (
            <div className="animate-fade-up">
              <h2 className="text-xl font-bold mb-2">اختر الخدمة المطلوبة</h2>
              <p className="text-sm text-muted-foreground mb-6">حدد الخدمة التي ترغب بحجزها</p>

              {services.length === 0 ? (
                <div className="text-center py-16 rounded-xl border bg-card">
                  <Stethoscope className="size-10 mx-auto mb-3 opacity-40 text-muted-foreground" />
                  <p className="text-muted-foreground">لا توجد خدمات متاحة حاليًا</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map(service => (
                    <button
                      key={service.id}
                      onClick={() => selectService(service)}
                      className="p-5 rounded-xl border bg-card hover:border-primary hover:shadow-md transition-all text-right group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                          <Stethoscope className="size-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold group-hover:text-primary transition-colors">{service.name}</h3>
                          {service.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{service.description}</p>
                          )}
                          <div className="flex items-center gap-3 mt-2">
                            {service.price_range && (
                              <span className="text-xs font-semibold text-primary">{service.price_range}</span>
                            )}
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3" />{service.duration} دقيقة
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Select Doctor & Time */}
          {booking.step === 2 && (
            <div className="animate-fade-up">
              <div className="flex items-center gap-2 mb-6">
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  <ArrowRight className="size-4" />
                </Button>
                <div>
                  <h2 className="text-xl font-bold">اختر الطبيب والموعد</h2>
                  <p className="text-sm text-muted-foreground">
                    الخدمة: {booking.selectedService?.name} — {availableDoctors.length} طبيب متاح
                  </p>
                </div>
              </div>

              {availableDoctors.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground rounded-xl border bg-card">
                  <User className="size-10 mx-auto mb-3 opacity-40" />
                  <p>لا يوجد أطباء متاحون حاليًا</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {availableDoctors.map(doctor => (
                    <DoctorAvailability
                      key={doctor.id}
                      doctor={doctor}
                      days={next7Days}
                      onSelect={(date, time) => selectSlot(doctor, date, time)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Patient Info */}
          {booking.step === 3 && (
            <div className="animate-fade-up">
              <div className="flex items-center gap-2 mb-6">
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  <ArrowRight className="size-4" />
                </Button>
                <div>
                  <h2 className="text-xl font-bold">بيانات المريض</h2>
                  <p className="text-sm text-muted-foreground">أدخل بياناتك لإتمام الحجز</p>
                </div>
              </div>

              {/* Selected summary */}
              <div className="p-4 rounded-xl border bg-primary/5 mb-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground">الخدمة</span>
                    <p className="font-medium">{booking.selectedService?.name}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">الطبيب</span>
                    <p className="font-medium">{booking.selectedDoctor?.name}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">التاريخ</span>
                    <p className="font-medium tabular-nums">{booking.selectedDate}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">الوقت</span>
                    <p className="font-medium tabular-nums">{booking.selectedTime}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-xl border bg-card space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">الاسم الكامل *</Label>
                    <Input id="name" placeholder="مثال: عبدالله محمد" value={nameInput} onChange={e => setNameInput(e.target.value)} />
                  </div>
                  <PhoneInput
                    id="booking-phone"
                    label="رقم الجوال"
                    required
                    value={phoneInput.displayValue}
                    onChange={phoneInput.handleChange}
                    onBlur={phoneInput.handleBlur}
                    error={phoneInput.error}
                    isValid={phoneInput.isValid}
                    isTouched={phoneInput.isTouched}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">البريد الإلكتروني (اختياري)</Label>
                  <Input id="email" type="email" placeholder="example@email.com" dir="ltr" className="text-left" value={emailInput} onChange={e => setEmailInput(e.target.value)} />
                </div>
                <Button
                  className="w-full bg-gradient-to-l from-[#1E88E5] to-[#1565C0]"
                  disabled={!nameInput || !phoneInput.isValid}
                  onClick={() => {
                    const result = phoneInput.validate();
                    if (result.isValid) {
                      setPatientInfo(nameInput, result.formatted, emailInput);
                    }
                  }}
                >
                  متابعة للتحقق من الهوية
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: OTP Verification */}
          {booking.step === 4 && !booking.otpVerified && (
            <div className="animate-fade-up">
              <div className="flex items-center gap-2 mb-6">
                <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
                  <ArrowRight className="size-4" />
                </Button>
                <div>
                  <h2 className="text-xl font-bold">تحقق من هويتك</h2>
                  <p className="text-sm text-muted-foreground">اختر طريقة استلام كود التفعيل لتأكيد الحجز</p>
                </div>
              </div>

              <div className="p-6 rounded-xl border bg-card space-y-6">
                {!booking.otpSent ? (
                  <div className="space-y-4">
                    <div className="text-center mb-4">
                      <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <ShieldCheck className="size-8 text-primary" />
                      </div>
                      <h3 className="font-semibold">اختر طريقة إرسال كود التحقق</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        سنرسل كود مكوّن من 6 أرقام لتأكيد هويتك
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-muted/50 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">المريض:</span>
                        <span className="font-medium">{booking.patientName}</span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-muted-foreground">الجوال:</span>
                        <span className="font-medium tabular-nums" dir="ltr">{booking.patientPhone}</span>
                      </div>
                      {booking.patientEmail && (
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-muted-foreground">الإيميل:</span>
                          <span className="font-medium" dir="ltr">{booking.patientEmail}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        disabled
                        title="SMS يحتاج مزود إرسال منفصل"
                        className="p-4 rounded-xl border-2 border-transparent bg-muted/30 text-center opacity-50 cursor-not-allowed"
                      >
                        <div className="size-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-2">
                          <Smartphone className="size-5 text-blue-600" />
                        </div>
                        <p className="text-sm font-semibold">رسالة SMS</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">غير مفعّل حاليًا</p>
                      </button>
                      <button
                        onClick={() => handleSendOtp('whatsapp')}
                        className="p-4 rounded-xl border-2 border-transparent hover:border-green-500 bg-muted/50 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all text-center group"
                      >
                        <div className="size-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                          <MessageCircle className="size-5 text-green-600" />
                        </div>
                        <p className="text-sm font-semibold">واتساب</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">على رقم الجوال</p>
                      </button>
                      {booking.patientEmail && (
                        <button
                          onClick={() => handleSendOtp('email')}
                          className="p-4 rounded-xl border-2 border-transparent hover:border-purple-500 bg-muted/50 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all text-center group"
                        >
                          <div className="size-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                            <Mail className="size-5 text-purple-600" />
                          </div>
                          <p className="text-sm font-semibold">البريد الإلكتروني</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{booking.patientEmail}</p>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="text-center">
                      <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <KeyRound className="size-7 text-primary" />
                      </div>
                      <h3 className="font-semibold">أدخل كود التحقق</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        تم إرسال رمز مكوّن من 6 أرقام{' '}
                        {booking.otpMethod === 'phone' ? 'عبر SMS' : booking.otpMethod === 'whatsapp' ? 'عبر واتساب' : 'للبريد الإلكتروني'}
                      </p>
                      <Badge variant="secondary" className="mt-2 text-xs gap-1">
                        {booking.otpMethod === 'phone' ? <Smartphone className="size-3" /> :
                         booking.otpMethod === 'whatsapp' ? <MessageCircle className="size-3" /> :
                         <Mail className="size-3" />}
                        {booking.otpMethod === 'email' ? booking.patientEmail : booking.patientPhone}
                      </Badge>
                    </div>

                    <div className="flex justify-center gap-2 sm:gap-3" dir="ltr" onPaste={handleOtpPaste}>
                      {otpInputs.map((digit, idx) => (
                        <input
                          key={idx}
                          id={`otp-${idx}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={e => handleOtpInput(idx, e.target.value)}
                          onKeyDown={e => handleOtpKeyDown(idx, e)}
                          className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-xl border-2 bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                            otpError ? 'border-red-400 focus:border-red-500' : digit ? 'border-primary' : 'border-border focus:border-primary'
                          }`}
                        />
                      ))}
                    </div>

                    {otpError && (
                      <p className="text-xs text-red-600 dark:text-red-400 text-center animate-in fade-in flex items-center justify-center gap-1">
                        <span className="size-1.5 rounded-full bg-red-500" />
                        {otpError}
                      </p>
                    )}

                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                      <p className="text-[11px] text-blue-700 dark:text-blue-300 text-center">
                        إذا كان وضع التطوير مفعّلًا سيظهر كود التحقق في رسالة الإرسال أو في البريد
                      </p>
                    </div>

                    <Button
                      className="w-full h-12 bg-gradient-to-l from-[#4CAF50] to-[#388E3C] text-base font-semibold"
                      onClick={handleVerifyOtp}
                      disabled={isVerifying || saving || otpInputs.join('').length < 6}
                    >
                      {isVerifying || saving ? (
                        <>
                          <RefreshCw className="size-4 animate-spin ml-2" />
                          {saving ? 'جارِ حفظ الحجز...' : 'جارِ التحقق...'}
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="size-4 ml-2" />
                          تأكيد الكود وإصدار الحجز
                        </>
                      )}
                    </Button>

                    <div className="flex items-center justify-center gap-3 text-sm">
                      <span className="text-muted-foreground">لم يصل الكود؟</span>
                      {countdown > 0 ? (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          إعادة الإرسال بعد {countdown} ثانية
                        </span>
                      ) : (
                        <button onClick={handleResendOtp} className="text-primary font-medium hover:underline text-sm">
                          إعادة الإرسال
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 5: Receipt */}
          {booking.step === 5 && booking.confirmed && (
            <div className="animate-fade-up">
              <BookingReceipt
                referenceNumber={booking.referenceNumber}
                qrToken={booking.qrToken}
                patientName={booking.patientName}
                patientPhone={booking.patientPhone}
                patientEmail={booking.patientEmail}
                doctorName={booking.selectedDoctor?.name || ''}
                specialty={booking.selectedDoctor?.specialty || clinic.specialty}
                serviceName={booking.selectedService?.name || ''}
                date={booking.selectedDate}
                time={booking.selectedTime}
                clinicName={clinic.name}
                clinicSpecialty={clinic.specialty}
                clinicCity={clinic.city}
                clinicPhone={clinic.phone || ''}
                clinicEmail={clinic.email || ''}
                clinicAddress={clinic.address || clinic.city}
              />

              <div className="flex gap-3 mt-6">
                <Link to={`/clinic/${clinic.id}`} className="flex-1">
                  <Button variant="outline" className="w-full">العودة للعيادة</Button>
                </Link>
                <Button className="flex-1" onClick={resetBooking}>حجز موعد آخر</Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function DoctorAvailability({
  doctor,
  days,
  onSelect,
}: {
  doctor: DbDoctor;
  days: { date: string; dayName: string; label: string }[];
  onSelect: (date: string, time: string) => void;
}) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const schedule = useMemo(() => doctor.schedule || [], [doctor.schedule]);

  const activeDays = useMemo(() => {
    return days.filter(d => {
      const slot = schedule.find(s => s.day === d.dayName);
      return slot?.isActive;
    });
  }, [days, schedule]);

  const timeSlots = useMemo(() => {
    if (!selectedDay) return [];
    const dayInfo = days.find(d => d.date === selectedDay);
    if (!dayInfo) return [];
    const scheduleSlot = schedule.find(s => s.day === dayInfo.dayName);
    if (!scheduleSlot || !scheduleSlot.isActive) return [];
    return generateTimeSlots(scheduleSlot.startTime, scheduleSlot.endTime);
  }, [selectedDay, days, schedule]);

  const avatarUrl = doctor.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="p-5 rounded-xl border bg-card">
      <div className="flex gap-4 mb-4">
        <img src={avatarUrl} alt={doctor.name} className="size-14 rounded-xl object-cover shrink-0" />
        <div className="flex-1">
          <h3 className="font-semibold">{doctor.name}</h3>
          <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
          <div className="flex items-center gap-3 mt-1">
            <div className="flex items-center gap-1">
              <Star className="size-3 text-yellow-500 fill-yellow-500" />
              <span className="text-xs font-medium tabular-nums">{doctor.rating_avg}</span>
              <span className="text-xs text-muted-foreground">({doctor.rating_count})</span>
            </div>
          </div>
          {doctor.sub_specialties && doctor.sub_specialties.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {doctor.sub_specialties.slice(0, 3).map(sub => (
                <Badge key={sub} variant="outline" className="text-[9px] px-1.5 py-0">{sub}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium text-muted-foreground">الأيام المتاحة:</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {activeDays.length > 0 ? activeDays.map(d => (
            <button
              key={d.date}
              onClick={() => setSelectedDay(selectedDay === d.date ? null : d.date)}
              className={`px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                selectedDay === d.date
                  ? 'bg-primary text-white border-primary'
                  : 'hover:border-primary/50 hover:bg-muted'
              }`}
            >
              {d.label}
            </button>
          )) : (
            <p className="text-xs text-muted-foreground">لا توجد مواعيد متاحة هذا الأسبوع</p>
          )}
        </div>

        {selectedDay && timeSlots.length > 0 && (
          <div className="pt-2 space-y-2 animate-in fade-in slide-in-from-top-1">
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Clock className="size-3" /> الأوقات المتاحة:
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {timeSlots.map(time => (
                <button
                  key={time}
                  onClick={() => onSelect(selectedDay, time)}
                  className="py-2 px-2 rounded-lg border text-xs font-medium tabular-nums hover:bg-primary hover:text-white hover:border-primary transition-colors"
                >
                  {time}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
