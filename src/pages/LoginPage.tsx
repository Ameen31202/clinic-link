import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, LogIn, ArrowLeft, ShieldCheck, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth, mapSupabaseUser } from '@/hooks/useAuth';
import { authService } from '@/lib/auth';
import { getErrorMessage } from '@/lib/errors';

type LoginMode = 'password' | 'otp-send' | 'otp-verify';

interface FormErrors {
  email?: string;
  password?: string;
  otp?: string;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user, login } = useAuth();

  const [mode, setMode] = useState<LoginMode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const redirectTo = (location.state as { from?: string })?.from || '/dashboard';
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, location.state]);

  // Countdown for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const validateEmail = (): boolean => {
    if (!email.trim()) {
      setErrors({ email: 'البريد الإلكتروني مطلوب' });
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: 'صيغة البريد الإلكتروني غير صحيحة' });
      return false;
    }
    return true;
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validateEmail()) return;
    if (!password.trim()) {
      setErrors({ password: 'كلمة المرور مطلوبة' });
      return;
    }
    if (password.length < 6) {
      setErrors({ password: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
      return;
    }

    setIsLoading(true);

    try {
      const user = await authService.signInWithPassword(email, password);
      login(mapSupabaseUser(user));
      toast({ title: 'مرحبًا بك', description: 'تم تسجيل الدخول بنجاح' });
      const redirectTo = (location.state as { from?: string })?.from || '/dashboard';
      navigate(redirectTo);
    } catch (error: unknown) {
      console.error('Login error:', error);
      setErrors({ password: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setErrors({});
    if (!validateEmail()) return;

    setIsLoading(true);
    try {
      const result = await authService.sendOtp(email, 'login');
      setMode('otp-verify');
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
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!otp.trim() || otp.length < 6) {
      setErrors({ otp: 'أدخل كود التحقق المكوّن من 6 أرقام' });
      return;
    }

    setIsLoading(true);
    try {
      const user = await authService.verifyLoginOtp(email, otp);
      if (user) {
        login(mapSupabaseUser(user));
        toast({ title: 'مرحبًا بك', description: 'تم تسجيل الدخول بنجاح' });
        const redirectTo = (location.state as { from?: string })?.from || '/dashboard';
        navigate(redirectTo);
      }
    } catch (error: unknown) {
      console.error('OTP verification error:', error);
      setErrors({ otp: 'كود التحقق غير صحيح أو منتهي الصلاحية' });
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setIsLoading(true);
    try {
      const result = await authService.sendOtp(email, 'login');
      setCountdown(60);
      toast({
        title: result.emailSent ? 'تم الإرسال' : 'وضع التطوير',
        description: result.demo_otp
          ? `لم يتم تفعيل SMTP بعد. كود التطوير: ${result.demo_otp}`
          : 'تم إعادة إرسال كود التحقق',
      });
    } catch (error: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل إعادة الإرسال' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    toast({
      title: 'Google OAuth غير مفعّل',
      description: 'تم تحويل المشروع إلى MySQL. يمكن ربط Google OAuth لاحقًا من خلال API خارجي.',
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-12 relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 size-80 bg-[#1E88E5]/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 size-80 bg-[#4CAF50]/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10" dir="rtl">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="size-4 rotate-180" />
          العودة للرئيسية
        </Link>

        {/* Card */}
        <div className="p-8 rounded-2xl border bg-card shadow-lg">
          {/* Logo & Header */}
          <div className="text-center mb-8">
            <div className="size-14 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#4CAF50] flex items-center justify-center mx-auto mb-4 shadow-md">
              <span className="text-white font-bold text-lg">CL</span>
            </div>
            <h1 className="text-2xl font-bold">تسجيل الدخول</h1>
            <p className="text-sm text-muted-foreground mt-1.5">أدخل بيانات حسابك للوصول إلى لوحة التحكم</p>
          </div>

          {/* Google OAuth */}
          <div className="space-y-3 mb-5">
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 gap-3 text-sm font-medium hover:bg-muted/80 border-2"
              onClick={handleGoogleLogin}
            >
              <svg className="size-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              تسجيل الدخول بحساب Google
            </Button>
          </div>

          {/* Divider */}
          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-3 text-muted-foreground">أو بالبريد الإلكتروني</span>
            </div>
          </div>

          {/* Login Mode Tabs */}
          {mode !== 'otp-verify' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-muted mb-5">
              <button
                type="button"
                onClick={() => { setMode('password'); setErrors({}); }}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  mode === 'password' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                بريد + كلمة مرور
              </button>
              <button
                type="button"
                onClick={() => { setMode('otp-send'); setErrors({}); }}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  mode === 'otp-send' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                دخول بكود OTP
              </button>
            </div>
          )}

          {/* Password Login Form */}
          {mode === 'password' && (
            <form onSubmit={handlePasswordLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium flex items-center gap-1.5">
                  <Mail className="size-3.5 text-muted-foreground" />
                  البريد الإلكتروني
                </Label>
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  className={`text-left h-11 ${errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (errors.email) setErrors(prev => ({ ...prev, email: undefined })); }}
                />
                {errors.email && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                    <span className="size-1 rounded-full bg-red-500 shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium flex items-center gap-1.5">
                  <Lock className="size-3.5 text-muted-foreground" />
                  كلمة المرور
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    className={`text-left h-11 pl-10 ${errors.password ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => { setPassword(e.target.value); if (errors.password) setErrors(prev => ({ ...prev, password: undefined })); }}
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
                {errors.password && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                    <span className="size-1 rounded-full bg-red-500 shrink-0" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked === true)}
                  />
                  <Label htmlFor="remember" className="text-xs text-muted-foreground cursor-pointer">
                    تذكرني
                  </Label>
                </div>
                <Link
                  to="/reset-password"
                  className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                >
                  نسيت كلمة المرور؟
                </Link>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90 text-base font-semibold gap-2"
              >
                {isLoading ? (
                  <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogIn className="size-4" />
                )}
                {isLoading ? 'جارِ تسجيل الدخول...' : 'تسجيل الدخول'}
              </Button>
            </form>
          )}

          {/* OTP Send Mode */}
          {mode === 'otp-send' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="otp-email" className="text-sm font-medium flex items-center gap-1.5">
                  <Mail className="size-3.5 text-muted-foreground" />
                  البريد الإلكتروني
                </Label>
                <Input
                  id="otp-email"
                  type="email"
                  dir="ltr"
                  className={`text-left h-11 ${errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (errors.email) setErrors(prev => ({ ...prev, email: undefined })); }}
                />
                {errors.email && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                    <span className="size-1 rounded-full bg-red-500 shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <p className="text-[11px] text-blue-700 dark:text-blue-300 text-center">
                  سنرسل كود تحقق مكوّن من 6 أرقام لبريدك الإلكتروني للدخول بدون كلمة مرور
                </p>
              </div>

              <Button
                type="button"
                onClick={handleSendOtp}
                disabled={isLoading}
                className="w-full h-11 bg-gradient-to-l from-[#4CAF50] to-[#388E3C] hover:opacity-90 text-base font-semibold gap-2"
              >
                {isLoading ? (
                  <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Mail className="size-4" />
                )}
                {isLoading ? 'جارِ الإرسال...' : 'إرسال كود التحقق'}
              </Button>
            </div>
          )}

          {/* OTP Verify Mode */}
          {mode === 'otp-verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="text-center">
                <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <KeyRound className="size-7 text-primary" />
                </div>
                <h3 className="font-semibold">أدخل كود التحقق</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  تم إرسال كود مكوّن من 6 أرقام إلى بريدك
                </p>
                <Badge variant="secondary" className="mt-2 text-xs gap-1">
                  <Mail className="size-3" />
                  {email}
                </Badge>
              </div>

              <div className="space-y-2">
                <Input
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  className={`text-center h-14 text-2xl tracking-[0.5em] font-mono ${errors.otp ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  placeholder="• • • •"
                  value={otp}
                  onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setErrors({}); }}
                  autoFocus
                />
                {errors.otp && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 justify-center animate-in fade-in slide-in-from-top-1">
                    <span className="size-1 rounded-full bg-red-500 shrink-0" />
                    {errors.otp}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isLoading || otp.length < 6}
                className="w-full h-11 bg-gradient-to-l from-[#4CAF50] to-[#388E3C] hover:opacity-90 text-base font-semibold gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    جارِ التحقق...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-4" />
                    تأكيد الدخول
                  </>
                )}
              </Button>

              {/* Resend */}
              <div className="flex items-center justify-center gap-3 text-sm">
                <span className="text-muted-foreground">لم يصل الكود؟</span>
                {countdown > 0 ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    إعادة الإرسال بعد {countdown} ثانية
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-primary font-medium hover:underline text-sm"
                  >
                    إعادة الإرسال
                  </button>
                )}
              </div>

              {/* Back to methods */}
              <button
                type="button"
                onClick={() => { setMode('password'); setOtp(''); setErrors({}); }}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                العودة لطرق الدخول الأخرى
              </button>
            </form>
          )}
        </div>

        {/* Register Link */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          ليس لديك حساب؟{' '}
          <Link to="/register" className="text-primary font-medium hover:underline">
            سجّل عيادتك الآن
          </Link>
        </p>
      </div>
    </div>
  );
}
