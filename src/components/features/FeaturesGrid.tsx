import {
  MonitorSmartphone, CalendarCheck, QrCode, MessageSquare,
  BarChart3, ShieldCheck, Palette, Globe2, Headphones
} from 'lucide-react';

const features = [
  {
    icon: MonitorSmartphone,
    title: 'صفحة هبوط لا كودية',
    description: 'أنشئ صفحة عيادتك الاحترافية بقوالب جاهزة. عدّل المحتوى، الصور، والخدمات بسهولة تامة.',
    color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  },
  {
    icon: CalendarCheck,
    title: 'نظام حجز متكامل',
    description: 'حجز مواعيد ذكي مع تحقق OTP، منع التداخل، وإرسال تأكيد فوري عبر واتساب.',
    color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  },
  {
    icon: QrCode,
    title: 'QR ديناميكي',
    description: 'رمز QR فريد لكل حجز يتحدث تلقائيًا. مسح سريع عند الوصول لتسجيل الدخول.',
    color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  },
  {
    icon: MessageSquare,
    title: 'إشعارات متعددة القنوات',
    description: 'واتساب، SMS، وإيميل. تذكير قبل الموعد، تأكيد الحجز، وتحديثات الطابور.',
    color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
  },
  {
    icon: BarChart3,
    title: 'تقارير وتحليلات',
    description: 'لوحة تحليلات شاملة: حجوزات، إيرادات، تقييمات، وأداء الأطباء في نظرة واحدة.',
    color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  },
  {
    icon: ShieldCheck,
    title: 'أمان طبي متقدم',
    description: 'تشفير AES-256، RLS، سجلات تدقيق، وامتثال معايير NCA وDHA.',
    color: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  },
  {
    icon: Palette,
    title: 'تخصيص كامل',
    description: 'غيّر الألوان، الشعار، والمحتوى بسهولة. صفحتك تعكس هوية عيادتك الفريدة.',
    color: 'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400',
  },
  {
    icon: Globe2,
    title: 'SEO متقدم',
    description: 'بيانات منظمة، Sitemap ديناميكي، Open Graph، وسرعة تحميل مثالية لمحركات البحث.',
    color: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400',
  },
  {
    icon: Headphones,
    title: 'دعم فني مستمر',
    description: 'فريق دعم متخصص 7 أيام في الأسبوع. نساعدك من التفعيل حتى الاحتراف.',
    color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  },
];

export default function FeaturesGrid() {
  return (
    <section className="py-16 lg:py-24 bg-muted/30">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3 text-balance">
            كل ما تحتاجه عيادتك في منصة واحدة
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty">
            أدوات احترافية صُممت خصيصًا للقطاع الصحي، لتبسيط العمليات وتحسين تجربة المرضى
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <div
              key={i}
              className="group p-6 rounded-xl bg-card border hover:shadow-lg hover:shadow-primary/5 transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className={`size-11 rounded-lg ${feature.color} flex items-center justify-center mb-4`}>
                <feature.icon className="size-5" />
              </div>
              <h3 className="font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
