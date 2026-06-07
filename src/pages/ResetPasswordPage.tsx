import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, KeyRound, ShieldCheck, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { authService } from '@/lib/auth';

type Step = 'email' | 'otp' | 'new-password' | 'success';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('email');
  const [isLoading, setIsLoading] = useState(false);

  // Email step
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  // OTP step
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [resetToken, setResetToken] = useState('');

  // Password step
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');

    if (!email.trim()) {
      setEmailError('البريد الإلكتروني مطلوب');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('صيغة البريد الإلكتروني غير صحيحة');
      return;
    }

    setIsLoading(true);

    try {
      const result = await authService.sendPasswordResetOtp(email);
      toast({
        title: result.emailSent ? 'تم الإرسال' : 'وضع التطوير',
        description: result.demo_otp
          ? `لم يتم تفعيل SMTP بعد. كود التطوير: ${result.demo_otp}`
          : 'تم إرسال كود التحقق إلى بريدك الإلكتروني',
      });
      setStep('otp');
    } catch (error) {
      console.error('Reset password error:', error);
      // Don't reveal if email exists or not for security
      toast({ title: 'تم الإرسال', description: 'إذا كان البريد مسجلًا لدينا، ستصلك رسالة بكود التحقق' });
      setStep('otp');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');

    if (!otp.trim()) {
      setOtpError('كود التحقق مطلوب');
      return;
    }
    if (otp.length < 6) {
      setOtpError('كود التحقق يجب أن يكون 6 أرقام');
      return;
    }

    setIsLoading(true);

    try {
      const result = await authService.verifyRecoveryOtp(email, otp);
      setResetToken(result.resetToken);
      toast({ title: 'تم التحقق', description: 'أدخل كلمة المرور الجديدة' });
      setStep('new-password');
    } catch (error) {
      console.error('OTP verification error:', error);
      setOtpError('كود التحقق غير صحيح أو منتهي الصلاحية');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!newPassword.trim()) {
      setPasswordError('كلمة المرور الجديدة مطلوبة');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError('كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('كلمتا المرور غير متطابقتين');
      return;
    }

    setIsLoading(true);

    try {
      await authService.updatePassword(email, newPassword, resetToken);
      setStep('success');
      toast({ title: 'تم التحديث', description: 'تم تغيير كلمة المرور بنجاح' });
    } catch (error) {
      console.error('Update password error:', error);
      setPasswordError('فشل تحديث كلمة المرور. حاول مرة أخرى');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setIsLoading(true);
    try {
      const result = await authService.sendPasswordResetOtp(email);
      toast({
        title: result.emailSent ? 'تم الإرسال' : 'وضع التطوير',
        description: result.demo_otp
          ? `لم يتم تفعيل SMTP بعد. كود التطوير: ${result.demo_otp}`
          : 'تم إعادة إرسال كود التحقق',
      });
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل إعادة الإرسال. حاول لاحقًا' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-12 relative" dir="rtl">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 size-80 bg-[#1E88E5]/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 size-80 bg-[#4CAF50]/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Back Link */}
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="size-4 rotate-180" />
          العودة لتسجيل الدخول
        </Link>

        {/* Card */}
        <div className="p-8 rounded-2xl border bg-card shadow-lg">
          {/* Step: Email */}
          {step === 'email' && (
            <>
              <div className="text-center mb-8">
                <div className="size-14 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#1565C0] flex items-center justify-center mx-auto mb-4 shadow-md">
                  <KeyRound className="size-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold">استعادة كلمة المرور</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  أدخل بريدك الإلكتروني وسنرسل لك كود تحقق لإعادة تعيين كلمة المرور
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="reset-email" className="text-sm font-medium flex items-center gap-1.5">
                    <Mail className="size-3.5 text-muted-foreground" />
                    البريد الإلكتروني
                  </Label>
                  <Input
                    id="reset-email"
                    type="email"
                    dir="ltr"
                    className={`text-left h-11 ${emailError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    placeholder="email@example.com"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setEmailError(''); }}
                    autoFocus
                  />
                  {emailError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                      <span className="size-1 rounded-full bg-red-500 shrink-0" />
                      {emailError}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90 text-base font-semibold gap-2"
                >
                  {isLoading ? (
                    <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Mail className="size-4" />
                  )}
                  {isLoading ? 'جارِ الإرسال...' : 'إرسال كود التحقق'}
                </Button>
              </form>
            </>
          )}

          {/* Step: OTP */}
          {step === 'otp' && (
            <>
              <div className="text-center mb-8">
                <div className="size-14 rounded-xl bg-gradient-to-br from-[#4CAF50] to-[#2E7D32] flex items-center justify-center mx-auto mb-4 shadow-md">
                  <ShieldCheck className="size-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold">التحقق من الكود</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  أدخل كود التحقق المرسل إلى
                </p>
                <p className="text-sm font-medium text-primary mt-1" dir="ltr">{email}</p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="otp-code" className="text-sm font-medium flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-muted-foreground" />
                    كود التحقق
                  </Label>
                  <Input
                    id="otp-code"
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={6}
                    className={`text-center h-12 text-xl tracking-[0.5em] font-mono ${otpError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    placeholder="• • • •"
                    value={otp}
                    onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setOtpError(''); }}
                    autoFocus
                  />
                  {otpError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                      <span className="size-1 rounded-full bg-red-500 shrink-0" />
                      {otpError}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 bg-gradient-to-l from-[#4CAF50] to-[#2E7D32] hover:opacity-90 text-base font-semibold gap-2"
                >
                  {isLoading ? (
                    <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  {isLoading ? 'جارِ التحقق...' : 'تأكيد الكود'}
                </Button>

                {/* Resend */}
                <div className="text-center pt-2">
                  <p className="text-xs text-muted-foreground">
                    لم يصلك الكود؟{' '}
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isLoading}
                      className="text-primary font-medium hover:underline"
                    >
                      إعادة إرسال
                    </button>
                  </p>
                </div>

                {/* Change email */}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => { setStep('email'); setOtp(''); setOtpError(''); }}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    تغيير البريد الإلكتروني
                  </button>
                </div>
              </form>
            </>
          )}

          {/* Step: New Password */}
          {step === 'new-password' && (
            <>
              <div className="text-center mb-8">
                <div className="size-14 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#1565C0] flex items-center justify-center mx-auto mb-4 shadow-md">
                  <Lock className="size-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold">كلمة مرور جديدة</h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  أدخل كلمة المرور الجديدة لحسابك
                </p>
              </div>

              <form onSubmit={handleUpdatePassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-sm font-medium flex items-center gap-1.5">
                    <Lock className="size-3.5 text-muted-foreground" />
                    كلمة المرور الجديدة
                  </Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      className={`text-left h-11 pl-10 ${passwordError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={e => { setNewPassword(e.target.value); setPasswordError(''); }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {/* Password strength indicator */}
                  {newPassword && (
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden flex gap-0.5">
                        <div className={`h-full rounded-full transition-all ${newPassword.length >= 8 ? 'bg-green-500 w-1/3' : 'bg-red-400 w-1/6'}`} />
                        <div className={`h-full rounded-full transition-all ${newPassword.length >= 8 ? 'bg-green-500 w-1/3' : 'bg-transparent w-1/3'}`} />
                        <div className={`h-full rounded-full transition-all ${newPassword.length >= 10 && /[!@#$%^&*]/.test(newPassword) ? 'bg-green-500 w-1/3' : 'bg-transparent w-1/3'}`} />
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {newPassword.length < 8 ? 'ضعيفة' : newPassword.length < 10 ? 'متوسطة' : 'قوية'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-sm font-medium flex items-center gap-1.5">
                    <Lock className="size-3.5 text-muted-foreground" />
                    تأكيد كلمة المرور
                  </Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    className={`text-left h-11 ${passwordError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={e => { setConfirmPassword(e.target.value); setPasswordError(''); }}
                  />
                  {passwordError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                      <span className="size-1 rounded-full bg-red-500 shrink-0" />
                      {passwordError}
                    </p>
                  )}
                </div>

                {/* Requirements */}
                <div className="p-3 rounded-lg bg-muted/50 space-y-1.5">
                  <p className="text-[11px] font-medium text-muted-foreground">متطلبات كلمة المرور:</p>
                  <div className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className={`size-3 ${newPassword.length >= 8 ? 'text-green-500' : 'text-muted-foreground'}`} />
                    <span className={newPassword.length >= 8 ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}>
                      8 أحرف على الأقل
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className={`size-3 ${newPassword === confirmPassword && confirmPassword.length > 0 ? 'text-green-500' : 'text-muted-foreground'}`} />
                    <span className={newPassword === confirmPassword && confirmPassword.length > 0 ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}>
                      تطابق كلمتي المرور
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90 text-base font-semibold gap-2"
                >
                  {isLoading ? (
                    <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Lock className="size-4" />
                  )}
                  {isLoading ? 'جارِ التحديث...' : 'تعيين كلمة المرور'}
                </Button>
              </form>
            </>
          )}

          {/* Step: Success */}
          {step === 'success' && (
            <div className="text-center py-6">
              <div className="size-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="size-8 text-green-600 dark:text-green-400" />
              </div>
              <h1 className="text-2xl font-bold">تم تغيير كلمة المرور</h1>
              <p className="text-sm text-muted-foreground mt-2">
                تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.
              </p>
              <Button
                onClick={() => navigate('/login')}
                className="mt-6 gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] h-11 px-8"
              >
                <LogIn className="size-4" />
                تسجيل الدخول
              </Button>
            </div>
          )}

          {/* Progress Indicator */}
          {step !== 'success' && (
            <div className="flex items-center justify-center gap-2 mt-6 pt-5 border-t">
              {(['email', 'otp', 'new-password'] as Step[]).map((s, idx) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`size-2.5 rounded-full transition-colors ${
                    step === s ? 'bg-primary scale-125' :
                    (['email', 'otp', 'new-password'].indexOf(step) > idx) ? 'bg-green-500' : 'bg-muted-foreground/30'
                  }`} />
                  {idx < 2 && <div className={`w-8 h-0.5 rounded-full transition-colors ${
                    (['email', 'otp', 'new-password'].indexOf(step) > idx) ? 'bg-green-500' : 'bg-muted-foreground/20'
                  }`} />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LogIn(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}
