import { Link } from 'react-router-dom';
import { Check, X, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PublicHeader from '@/components/layout/PublicHeader';
import PublicFooter from '@/components/layout/PublicFooter';
import { SUBSCRIPTION_PLANS } from '@/constants/config';

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="py-16 lg:py-20 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-bl from-blue-50 via-background to-green-50/30 dark:from-blue-950/20 dark:via-background dark:to-green-950/10" />
          <div className="relative w-full px-4 sm:px-6 lg:px-8">
            <Badge variant="secondary" className="mb-4 gap-1">
              <Sparkles className="size-3" />
              خطط تناسب كل عيادة
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-balance">
              اختر الخطة المناسبة لعيادتك
            </h1>
            <p className="text-muted-foreground max-w-lg mx-auto text-pretty">
              ابدأ مجانًا لمدة 14 يومًا. بدون بطاقة ائتمانية. ترقية أو إلغاء في أي وقت.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section className="pb-16 lg:pb-24">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {SUBSCRIPTION_PLANS.map(plan => (
                <div
                  key={plan.id}
                  className={`relative p-6 rounded-2xl border bg-card transition-shadow hover:shadow-lg ${
                    plan.highlighted ? 'border-primary shadow-lg shadow-primary/10 ring-1 ring-primary' : ''
                  }`}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-white px-3">
                        الأكثر طلبًا
                      </Badge>
                    </div>
                  )}
                  <div className="text-center mb-6">
                    <h3 className="font-bold text-lg">{plan.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
                    <div className="mt-4">
                      <span className="text-3xl font-bold tabular-nums">{plan.price}</span>
                      <span className="text-sm text-muted-foreground"> {plan.currency}{plan.period}</span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="size-4 text-green-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                    {plan.limitations.map((lim, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <X className="size-4 text-red-400 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>

                  <Link to="/register">
                    <Button
                      className={`w-full ${
                        plan.highlighted
                          ? 'bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90'
                          : ''
                      }`}
                      variant={plan.highlighted ? 'default' : 'outline'}
                    >
                      ابدأ تجربة مجانية
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 border-t bg-muted/30">
          <div className="w-full px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-center mb-8">أسئلة شائعة</h2>
            <div className="space-y-4">
              {[
                { q: 'هل يمكنني تجربة المنصة مجانًا؟', a: 'نعم، نوفر تجربة مجانية لمدة 14 يومًا بكامل المميزات دون الحاجة لبطاقة ائتمانية.' },
                { q: 'هل يمكنني الترقية أو خفض الخطة؟', a: 'بالتأكيد. يمكنك تغيير خطتك في أي وقت من لوحة التحكم. التغيير يسري فورًا.' },
                { q: 'ما طرق الدفع المتاحة؟', a: 'ندعم بطاقات الائتمان/السحب (فيزا، ماستركارد) و Apple Pay و مدى عبر Stripe و Moyasar.' },
                { q: 'هل بياناتي آمنة؟', a: 'نستخدم تشفير AES-256 وTLS 1.3 مع امتثال كامل لمعايير حماية البيانات الطبية وGDPR.' },
                { q: 'هل يمكنني تصدير بياناتي؟', a: 'نعم، تملك بياناتك بالكامل ويمكنك تصديرها في أي وقت بصيغ متعددة (CSV, JSON, PDF).' },
              ].map((item, i) => (
                <div key={i} className="p-5 rounded-xl border bg-card">
                  <h3 className="font-semibold text-sm">{item.q}</h3>
                  <p className="text-sm text-muted-foreground mt-2">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16">
          <div className="w-full px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl font-bold mb-3">جاهز للبدء؟</h2>
            <p className="text-muted-foreground mb-6">انضم لمئات العيادات التي تستخدم Clinic Link يوميًا</p>
            <Link to="/register">
              <Button size="lg" className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] gap-2">
                ابدأ الآن مجانًا
                <ArrowLeft className="size-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
