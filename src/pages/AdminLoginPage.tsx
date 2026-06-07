import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, Mail, Lock, LogIn, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { adminService } from '@/lib/adminService';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('جميع الحقول مطلوبة');
      return;
    }

    setIsLoading(true);
    try {
      await adminService.login(email.trim(), password);
      toast({ title: 'مرحبًا بمالك المنصة', description: 'تم تسجيل الدخول بنجاح من قاعدة البيانات' });
      navigate('/admin');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'بيانات الدخول غير صحيحة');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-12 relative" dir="rtl">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 size-80 bg-red-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 size-80 bg-orange-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="size-4" />
          العودة للرئيسية
        </Link>

        <div className="p-8 rounded-2xl border bg-card shadow-lg">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="size-14 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-md">
              <Shield className="size-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold">لوحة المالك</h1>
            <p className="text-sm text-muted-foreground mt-1.5">دخول مدير المنصة — صلاحيات كاملة</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="admin-email" className="text-sm font-medium flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                البريد الإلكتروني
              </Label>
              <Input
                id="admin-email"
                type="email"
                dir="ltr"
                className="text-left h-11"
                placeholder="owner@cliniclink.app"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(''); }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-password" className="text-sm font-medium flex items-center gap-1.5">
                <Lock className="size-3.5 text-muted-foreground" />
                كلمة المرور
              </Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  className="text-left h-11 pl-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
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
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 animate-in fade-in">
                <span className="size-1 rounded-full bg-red-500 shrink-0" />
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-gradient-to-l from-red-500 to-orange-500 hover:opacity-90 text-base font-semibold gap-2"
            >
              {isLoading ? (
                <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <LogIn className="size-4" />
              )}
              {isLoading ? 'جارِ التحقق...' : 'دخول لوحة الإدارة'}
            </Button>
          </form>

          {/* Demo */}
          <div className="mt-6 pt-5 border-t">
            <p className="text-[11px] text-muted-foreground text-center mb-2.5">بيانات تجريبية:</p>
            <div className="flex flex-col gap-1.5 items-center">
              <code className="text-xs bg-muted px-3 py-1 rounded-md font-mono">owner@cliniclink.app</code>
              <code className="text-xs bg-muted px-3 py-1 rounded-md font-mono">admin123</code>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          هذه اللوحة مخصصة لمالك المنصة فقط. إذا كنت صاحب عيادة{' '}
          <Link to="/login" className="text-primary font-medium hover:underline">
            سجّل دخولك هنا
          </Link>
        </p>
      </div>
    </div>
  );
}
