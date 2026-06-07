import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Shield, Zap, Globe, CalendarDays, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import heroImg from '@/assets/hero-illustration.jpg';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-bl from-blue-50 via-background to-green-50/30 dark:from-blue-950/20 dark:via-background dark:to-green-950/10" />
      <div className="absolute top-20 left-20 size-72 bg-[#1E88E5]/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 size-96 bg-[#4CAF50]/5 rounded-full blur-3xl" />

      <div className="relative w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Content */}
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
              <Sparkles className="size-3" />
              منصة طبية عراقية متكاملة — ابدأ في دقائق
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
              أدِر عيادتك في العراق بذكاء مع{' '}
              <span className="text-gradient">Clinic Link</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed text-pretty">
              صفحة هبوط احترافية، حجز مواعيد ذكي، طابور فوري، وإشعارات متعددة القنوات.
              كل ما تحتاجه لتحويل عيادتك رقميًا بدون كود.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register">
                <Button size="lg" className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90 gap-2 text-base px-6">
                  سجّل عيادتك مجانًا
                  <ArrowLeft className="size-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="text-base px-6">
                  دخول لوحة التحكم
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-6 pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground tabular-nums">+320</p>
                <p className="text-xs text-muted-foreground">عيادة مسجلة</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground tabular-nums">+45K</p>
                <p className="text-xs text-muted-foreground">حجز مكتمل</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground tabular-nums">4.8</p>
                <p className="text-xs text-muted-foreground">تقييم المنصة</p>
              </div>
            </div>
          </div>

          {/* Illustration */}
          <div className="lg:col-span-5 relative">
            <div className="relative animate-float">
              <img
                src={heroImg}
                alt="Clinic Link Platform"
                className="w-full rounded-2xl shadow-2xl shadow-primary/10"
              />
              {/* Floating Cards */}
              <div className="absolute -top-4 -right-4 glass-card rounded-xl p-3 shadow-lg animate-fade-in" style={{ animationDelay: '0.3s' }}>
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <CalendarDays className="size-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium">حجز جديد</p>
                    <p className="text-[10px] text-muted-foreground">قبل 3 دقائق</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -left-4 glass-card rounded-xl p-3 shadow-lg animate-fade-in" style={{ animationDelay: '0.6s' }}>
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <BarChart3 className="size-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium">+23% هذا الشهر</p>
                    <p className="text-[10px] text-muted-foreground">نمو الحجوزات</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Strip */}
      <div className="relative border-t bg-card/50">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Globe, label: 'صفحة هبوط احترافية', desc: 'بدون أي كود' },
              { icon: CalendarDays, label: 'حجز ذكي', desc: 'OTP + QR + طابور' },
              { icon: Shield, label: 'أمان متقدم', desc: 'تشفير + RLS + تدقيق' },
              { icon: Zap, label: 'أداء فائق', desc: 'تحميل < 1.5 ثانية' },
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <feat.icon className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{feat.label}</p>
                  <p className="text-xs text-muted-foreground">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
