import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2, User, Mail, Eye, EyeOff,
  ArrowLeft, ArrowRight, CheckCircle2, Stethoscope, CalendarDays,
  ShieldCheck, Sparkles, Clock, Gift, CreditCard, KeyRound, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth, mapSupabaseUser } from '@/hooks/useAuth';
import { authService } from '@/lib/auth';
import { clinicService } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';
import PublicHeader from '@/components/layout/PublicHeader';
import PublicFooter from '@/components/layout/PublicFooter';
import { SPECIALTIES } from '@/constants/mockData';

const IRAQI_CITIES = [
  'بغداد', 'البصرة', 'أربيل', 'النجف', 'كربلاء', 'الموصل',
  'السليمانية', 'الحلة', 'كركوك', 'الناصرية', 'الديوانية',
  'العمارة', 'الكوت', 'الرمادي', 'الفلوجة', 'سامراء', 'تكريت', 'دهوك',
];

const STEPS = [
  { id: 1, label: 'بيانات المالك', icon: User },
  { id: 2, label: 'التحقق (OTP)', icon: ShieldCheck },
  { id: 3, label: 'بيانات العيادة', icon: Building2 },
  { id: 4, label: 'الباقة التجريبية', icon: Gift },
  { id: 5, label: 'تأكيد', icon: CheckCircle2 },
];

// If user already logged in, we skip steps 1 and 2
const STEPS_LOGGED_IN = [
  { id: 3, label: 'بيانات العيادة', icon: Building2 },
  { id: 4, label: 'الباقة التجريبية', icon: Gift },
  { id: 5, label: 'تأكيد', icon: CheckCircle2 },
];

export default function RegisterClinicPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, login } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Step 1: Owner info
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2: OTP verification
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);

  // Step 3: Clinic info
  const [clinicName, setClinicName] = useState('');
  const [clinicSpecialty, setClinicSpecialty] = useState('');
  const [clinicCity, setClinicCity] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [clinicEmail, setClinicEmail] = useState('');

  // Step 4: Plan accepted
  const [acceptedTrial, setAcceptedTrial] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // If user is already logged in, skip to clinic setup (step 3)
  useEffect(() => {
    if (user && step < 3) {
      setStep(3);
    }
  }, [step, user]);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const validateStep1 = () => {
    if (!ownerName.trim()) { toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل اسمك الكامل' }); return false; }
    if (!ownerEmail.trim() || !ownerEmail.includes('@')) { toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل بريد إلكتروني صحيح' }); return false; }
    if (!ownerPhone.trim()) { toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل رقم الهاتف' }); return false; }
    if (password.length < 6) { toast({ variant: 'destructive', title: 'خطأ', description: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' }); return false; }
    if (password !== confirmPassword) { toast({ variant: 'destructive', title: 'خطأ', description: 'كلمتا المرور غير متطابقتين' }); return false; }
    return true;
  };

  const validateStep3 = () => {
    if (!clinicName.trim()) { toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل اسم العيادة' }); return false; }
    if (!clinicSpecialty) { toast({ variant: 'destructive', title: 'خطأ', description: 'اختر تخصص العيادة' }); return false; }
    if (!clinicCity) { toast({ variant: 'destructive', title: 'خطأ', description: 'اختر المدينة' }); return false; }
    if (!clinicPhone.trim()) { toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل رقم هاتف العيادة' }); return false; }
    return true;
  };

  const handleSendOtp = async () => {
    setLoading(true);
    setOtpError('');
    try {
      const result = await authService.sendOtp(ownerEmail, 'signup');
      setCountdown(60);
      toast({
        title: result.emailSent ? 'تم الإرسال' : 'وضع التطوير',
        description: result.demo_otp
          ? `لم يتم تفعيل SMTP بعد. كود التطوير: ${result.demo_otp}`
          : 'تم إرسال كود التحقق إلى بريدك الإلكتروني',
      });
    } catch (error: unknown) {
      console.error('Send OTP error:', error);
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(error, 'فشل إرسال كود التحقق') });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim() || otpCode.length < 6) {
      setOtpError('أدخل كود التحقق المكوّن من 6 أرقام');
      return;
    }

    setIsVerifying(true);
    setOtpError('');

    try {
      const supabaseUser = await authService.verifyOtpAndSetPassword(ownerEmail, otpCode, password, ownerName, ownerPhone);
      if (supabaseUser) {
        login(mapSupabaseUser(supabaseUser));
        toast({ title: 'تم التحقق بنجاح', description: 'تم إنشاء حسابك — أكمل إعداد العيادة' });
        setStep(3);
      }
    } catch (error: unknown) {
      console.error('OTP verification error:', error);
      setOtpError('كود التحقق غير صحيح أو منتهي الصلاحية');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;
    await handleSendOtp();
  };

  const handleNextStep = async () => {
    if (step === 1) {
      if (!validateStep1()) return;
      setStep(2);
      setTimeout(() => handleSendOtp(), 300);
      return;
    }
    if (step === 3 && !validateStep3()) return;
    if (step === 4) {
      if (!acceptedTrial) { toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى الموافقة على الباقة التجريبية' }); return; }
      if (!acceptedTerms) { toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى الموافقة على الشروط والأحكام' }); return; }
    }
    setStep(prev => Math.min(prev + 1, 5));
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يجب تسجيل الدخول أولاً' });
      return;
    }

    setLoading(true);

    try {
      // Create clinic in MySQL through the backend API
      const clinic = await clinicService.createClinic({
        name: clinicName,
        specialty: clinicSpecialty,
        city: clinicCity,
        address: clinicAddress || undefined,
        phone: clinicPhone || undefined,
        email: clinicEmail || undefined,
        ownerId: user.id,
      });

      // Set as active clinic
      clinicService.setActiveClinic(clinic.id);

      // Subscription data is now stored in MySQL in clinic_subscriptions.

      toast({ title: 'تم التسجيل بنجاح!', description: `تم إنشاء عيادة "${clinicName}" — باقتك التجريبية مفعّلة لمدة 14 يومًا` });
      navigate('/dashboard');
    } catch (error: unknown) {
      console.error('Clinic creation error:', error);
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(error, 'فشل إنشاء العيادة') });
    } finally {
      setLoading(false);
    }
  };

  const activeSteps = user && step >= 3 ? STEPS_LOGGED_IN : STEPS;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30" dir="rtl">
      <PublicHeader />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title */}
        <div className="max-w-3xl mx-auto text-center mb-8">
          <Badge variant="secondary" className="mb-3 gap-1">
            <Gift className="size-3" />
            {user ? 'أضف عيادة جديدة' : '14 يوم مجانًا'}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {user ? 'إنشاء عيادة جديدة' : 'سجّل عيادتك في Clinic Link'}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {user
              ? 'كل عيادة تعمل بسير عمل مستقل — طابور وحجوزات ومواعيد منفصلة'
              : 'ابدأ بإدارة عيادتك رقميًا — حجز أونلاين، إدارة طابور، موقع مستقل'}
          </p>
        </div>

        {/* Stepper */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto pb-2">
            {activeSteps.map((s, i) => {
              const Icon = s.icon;
              const isActive = step === s.id;
              const isComplete = step > s.id;
              return (
                <div key={s.id} className="flex items-center gap-1 sm:gap-2">
                  <div className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isActive ? 'bg-primary text-white' :
                    isComplete ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {isComplete ? <CheckCircle2 className="size-3.5" /> : <Icon className="size-3.5" />}
                    <span className="hidden sm:inline">{s.label}</span>
                  </div>
                  {i < activeSteps.length - 1 && (
                    <div className={`w-4 sm:w-8 h-0.5 rounded ${isComplete ? 'bg-green-400' : 'bg-border'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          {/* Step 1: Owner Info */}
          {step === 1 && !user && (
            <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm animate-in fade-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <User className="size-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">بيانات صاحب العيادة</h2>
                  <p className="text-xs text-muted-foreground">المعلومات الشخصية لتسجيل حسابك</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>الاسم الكامل *</Label>
                    <Input placeholder="مثال: د. أحمد محمد" value={ownerName} onChange={e => setOwnerName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>رقم الهاتف *</Label>
                    <Input placeholder="07XX XXX XXXX" value={ownerPhone} onChange={e => setOwnerPhone(e.target.value)} dir="ltr" className="text-left" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>البريد الإلكتروني *</Label>
                  <Input type="email" placeholder="your@email.com" value={ownerEmail} onChange={e => setOwnerEmail(e.target.value)} dir="ltr" className="text-left" />
                  <p className="text-[10px] text-muted-foreground">سيتم إرسال كود التحقق لهذا البريد</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>كلمة المرور *</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="6 أحرف على الأقل"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        dir="ltr"
                        className="text-left pl-10"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>تأكيد كلمة المرور *</Label>
                    <Input type="password" placeholder="أعد إدخال كلمة المرور" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} dir="ltr" className="text-left" />
                  </div>
                </div>

                {password && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${password.length >= 8 ? 'w-full bg-green-500' : password.length >= 6 ? 'w-2/3 bg-yellow-500' : 'w-1/3 bg-red-500'}`} />
                    </div>
                    <span className={`text-[10px] ${password.length >= 8 ? 'text-green-600' : password.length >= 6 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {password.length >= 8 ? 'قوية' : password.length >= 6 ? 'متوسطة' : 'ضعيفة'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && !user && (
            <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm animate-in fade-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-11 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <ShieldCheck className="size-5 text-green-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">التحقق من البريد الإلكتروني</h2>
                  <p className="text-xs text-muted-foreground">أدخل كود التحقق المرسل إلى بريدك</p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="text-center">
                  <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <KeyRound className="size-8 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    تم إرسال كود مكوّن من 6 أرقام إلى
                  </p>
                  <Badge variant="secondary" className="mt-2 text-sm gap-1.5">
                    <Mail className="size-3.5" />
                    {ownerEmail}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <Input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={6}
                    className={`text-center h-14 text-2xl tracking-[0.5em] font-mono ${otpError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    placeholder="• • • •"
                    value={otpCode}
                    onChange={e => { setOtpCode(e.target.value.replace(/\D/g, '')); setOtpError(''); }}
                    autoFocus
                  />
                  {otpError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 justify-center animate-in fade-in">
                      <span className="size-1 rounded-full bg-red-500 shrink-0" />
                      {otpError}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={isVerifying || otpCode.length < 6}
                  className="w-full h-12 bg-gradient-to-l from-[#4CAF50] to-[#388E3C] text-base font-semibold gap-2"
                >
                  {isVerifying ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      جارِ التحقق...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-4" />
                      تأكيد الكود وإنشاء الحساب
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
                    <button type="button" onClick={handleResendOtp} className="text-primary font-medium hover:underline text-sm">
                      إعادة الإرسال
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => { setStep(1); setOtpCode(''); setOtpError(''); }}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  تغيير البريد الإلكتروني
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Clinic Info */}
          {step === 3 && (
            <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm animate-in fade-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building2 className="size-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">بيانات العيادة</h2>
                  <p className="text-xs text-muted-foreground">
                    {user ? `مرحبًا ${user.username} — أدخل معلومات العيادة الجديدة` : 'أدخل معلومات عيادتك لإنشاء صفحتها'}
                  </p>
                </div>
              </div>

              {user && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 mb-5 flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-green-600 shrink-0" />
                  <p className="text-xs text-green-700 dark:text-green-300">
                    أنت مسجّل الدخول بصفتك <strong>{user.email}</strong> — يمكنك إنشاء عيادات غير محدودة
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>اسم العيادة *</Label>
                    <Input placeholder="مثال: عيادات دجلة الطبية" value={clinicName} onChange={e => setClinicName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>التخصص الرئيسي *</Label>
                    <select value={clinicSpecialty} onChange={e => setClinicSpecialty(e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">اختر التخصص</option>
                      {SPECIALTIES.map(s => (<option key={s} value={s}>{s}</option>))}
                      <option value="متعدد التخصصات">متعدد التخصصات</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>المدينة *</Label>
                    <select value={clinicCity} onChange={e => setClinicCity(e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">اختر المدينة</option>
                      {IRAQI_CITIES.map(c => (<option key={c} value={c}>{c}</option>))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>العنوان التفصيلي</Label>
                    <Input placeholder="الحي / الشارع / أقرب نقطة دالة" value={clinicAddress} onChange={e => setClinicAddress(e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>هاتف العيادة *</Label>
                    <Input placeholder="07XX XXX XXXX" value={clinicPhone} onChange={e => setClinicPhone(e.target.value)} dir="ltr" className="text-left" />
                  </div>
                  <div className="space-y-2">
                    <Label>بريد العيادة (اختياري)</Label>
                    <Input type="email" placeholder="clinic@email.com" value={clinicEmail} onChange={e => setClinicEmail(e.target.value)} dir="ltr" className="text-left" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Trial Package */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="p-6 sm:p-8 rounded-2xl border-2 border-primary/30 bg-card shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-l from-[#1E88E5] to-[#4CAF50]" />
                
                <div className="flex items-center gap-3 mb-6">
                  <div className="size-11 rounded-xl bg-gradient-to-br from-[#1E88E5]/20 to-[#4CAF50]/20 flex items-center justify-center">
                    <Gift className="size-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">الباقة التجريبية المجانية</h2>
                    <p className="text-xs text-muted-foreground">14 يوم تجربة كاملة بدون رسوم</p>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 mr-auto">مجانًا</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  {[
                    { icon: Building2, text: 'صفحة عيادة مستقلة' },
                    { icon: CalendarDays, text: 'نظام حجز مواعيد أونلاين' },
                    { icon: Stethoscope, text: 'إدارة أطباء وخدمات' },
                    { icon: Clock, text: 'شاشة طابور لحظية' },
                    { icon: ShieldCheck, text: 'تأكيد حجز بكود OTP' },
                    { icon: CreditCard, text: 'إيصال إلكتروني + QR' },
                  ].map(item => (
                    <div key={item.text} className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/50">
                      <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <item.icon className="size-4 text-primary" />
                      </div>
                      <span className="text-sm">{item.text}</span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-blue-700 dark:text-blue-300 font-medium">تبدأ اليوم</span>
                    <span className="text-blue-600 dark:text-blue-400 tabular-nums font-bold">
                      {new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-blue-700 dark:text-blue-300 font-medium">تنتهي بعد 14 يوم</span>
                    <span className="text-blue-600 dark:text-blue-400 tabular-nums font-bold">
                      {new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-600/70 dark:text-blue-400/70 pt-1 border-t border-blue-200 dark:border-blue-700">
                    بعد انتهاء الفترة التجريبية يمكنك ترقية حسابك أو سيتم تجميد العيادة. لن يتم خصم أي مبلغ تلقائيًا.
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input type="checkbox" checked={acceptedTrial} onChange={e => setAcceptedTrial(e.target.checked)} className="mt-0.5 size-4 rounded border-gray-300 text-primary focus:ring-primary" />
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      أوافق على تفعيل الباقة التجريبية المجانية (14 يوم) بكامل المميزات
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input type="checkbox" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} className="mt-0.5 size-4 rounded border-gray-300 text-primary focus:ring-primary" />
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      أوافق على <span className="text-primary font-medium hover:underline">الشروط والأحكام</span> و<span className="text-primary font-medium hover:underline">سياسة الخصوصية</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Confirmation */}
          {step === 5 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm">
                <div className="text-center mb-6">
                  <div className="size-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="size-8 text-green-600" />
                  </div>
                  <h2 className="text-xl font-bold">مراجعة وتأكيد التسجيل</h2>
                  <p className="text-sm text-muted-foreground mt-1">تأكد من صحة البيانات قبل إنشاء العيادة</p>
                </div>

                <div className="space-y-4">
                  {/* Owner Info */}
                  <div className="p-4 rounded-xl border bg-muted/30">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <User className="size-3" />
                      صاحب العيادة
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-xs text-muted-foreground">الاسم</span><p className="font-medium">{user?.username || ownerName}</p></div>
                      <div><span className="text-xs text-muted-foreground">البريد</span><p className="font-medium" dir="ltr">{user?.email || ownerEmail}</p></div>
                    </div>
                  </div>

                  {/* Clinic Info */}
                  <div className="p-4 rounded-xl border bg-muted/30">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <Building2 className="size-3" />
                      بيانات العيادة
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-xs text-muted-foreground">اسم العيادة</span><p className="font-medium">{clinicName}</p></div>
                      <div><span className="text-xs text-muted-foreground">التخصص</span><p className="font-medium">{clinicSpecialty}</p></div>
                      <div><span className="text-xs text-muted-foreground">المدينة</span><p className="font-medium">{clinicCity}</p></div>
                      <div><span className="text-xs text-muted-foreground">هاتف العيادة</span><p className="font-medium tabular-nums" dir="ltr">{clinicPhone}</p></div>
                      {clinicAddress && <div className="col-span-2"><span className="text-xs text-muted-foreground">العنوان</span><p className="font-medium">{clinicAddress}</p></div>}
                    </div>
                  </div>

                  {/* Plan */}
                  <div className="p-4 rounded-xl border bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800">
                    <h3 className="text-xs font-semibold text-green-700 dark:text-green-300 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <Gift className="size-3" />
                      الباقة
                    </h3>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-green-700 dark:text-green-300">باقة تجريبية مجانية</span>
                      <Badge className="bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200">14 يوم</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-6 gap-3">
            {step > (user ? 3 : 1) && step !== 2 ? (
              <Button variant="outline" onClick={() => setStep(prev => prev - 1)} className="gap-2">
                <ArrowRight className="size-4" />
                السابق
              </Button>
            ) : step === 1 && !user ? (
              <Link to="/login">
                <Button variant="ghost" className="text-sm text-muted-foreground">
                  لديك حساب؟ سجّل دخول
                </Button>
              </Link>
            ) : step === 3 && user ? (
              <Link to="/dashboard">
                <Button variant="ghost" className="text-sm text-muted-foreground gap-1.5">
                  <ArrowRight className="size-3.5" />
                  العودة للوحة التحكم
                </Button>
              </Link>
            ) : <div />}

            {step !== 2 && step < 5 ? (
              <Button onClick={handleNextStep} className="gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                التالي
                <ArrowLeft className="size-4" />
              </Button>
            ) : step === 5 ? (
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="gap-2 bg-gradient-to-l from-[#4CAF50] to-[#388E3C] min-w-[160px]"
              >
                {loading ? (
                  <>
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جارِ الإنشاء...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    إنشاء العيادة
                  </>
                )}
              </Button>
            ) : null}
          </div>

          {/* Workflow info */}
          {step !== 2 && (
            <div className="mt-8 p-4 rounded-xl border border-dashed border-primary/30 bg-primary/5">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                {user ? 'كل عيادة تعمل بشكل مستقل' : 'كيف يعمل النظام بعد التسجيل؟'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(user ? [
                  { step: '1', title: 'عيادات غير محدودة', desc: 'أنشئ عيادات متعددة بسير عمل مستقل لكل واحدة' },
                  { step: '2', title: 'طابور مستقل', desc: 'كل عيادة لها شاشة بث وطابور خاص بها' },
                  { step: '3', title: 'مواعيد منفصلة', desc: 'حجوزات وأطباء وخدمات لكل عيادة على حدة' },
                  { step: '4', title: 'إدارة مركزية', desc: 'تنقّل بين عياداتك من لوحة تحكم واحدة' },
                ] : [
                  { step: '1', title: 'تنظيم العيادة', desc: 'أضف أطباءك وخدماتك وساعات العمل' },
                  { step: '2', title: 'استقبال الحجوزات', desc: 'المرضى يحجزون أونلاين ويستلمون إيصال + QR' },
                  { step: '3', title: 'إدارة الطابور', desc: 'تحكم بسير المرضى وعرض على الشاشة' },
                  { step: '4', title: 'متابعة وتحليل', desc: 'تقارير وإحصائيات لتحسين أداء العيادة' },
                ]).map(item => (
                  <div key={item.step} className="flex items-start gap-3 p-3 rounded-lg bg-background/50">
                    <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-primary">{item.step}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
