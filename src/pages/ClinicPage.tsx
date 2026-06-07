import { useState, useEffect, useMemo, type SVGProps } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star, Phone, Mail, MapPin, Map, Clock, CalendarPlus, Copy, MessageCircle, Search, Instagram, Facebook, Send as SendIcon, Moon, Sun, Menu, X, Loader2, Building2, ArrowUp } from 'lucide-react';
import ClinicChatbot from '@/components/features/ClinicChatbot';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useTheme } from '@/hooks/useTheme';
import { clinicService, type Clinic, type DbDoctor, type DbService, type PublicReview } from '@/lib/clinicService';

export default function ClinicPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [services, setServices] = useState<DbService[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (slug) loadClinicData(slug);
  }, [slug]);

  const loadClinicData = async (clinicId: string) => {
    setLoading(true);
    setError('');
    try {
      const clinicData = await clinicService.getClinicById(clinicId);
      if (!clinicData) {
        setError('العيادة غير موجودة');
        setLoading(false);
        return;
      }
      setClinic(clinicData);

      const publicData = await clinicService.getPublicData(clinicData.id).catch((): null => null);
      if (publicData) {
        setDoctors(publicData.doctors.filter((d: DbDoctor) => d.status !== 'frozen'));
        setServices(publicData.services.filter((s: DbService) => s.is_active));
        setReviews(publicData.reviews || []);
      } else {
        const [docsData, svcsData] = await Promise.all([
          clinicService.getDoctors(clinicData.id),
          clinicService.getServices(clinicData.id),
        ]);
        setDoctors(docsData.filter((d: DbDoctor) => d.status !== 'frozen'));
        setServices(svcsData.filter((s: DbService) => s.is_active));
      }
    } catch (err) {
      console.error('Error loading clinic:', err);
      setError('خطأ في تحميل بيانات العيادة');
    } finally {
      setLoading(false);
    }
  };

  const socialLinks = useMemo(() => {
    const sl = clinic?.social_links as Record<string, string> | null;
    return {
      whatsapp: sl?.whatsapp ? `https://wa.me/${sl.whatsapp.replace('+', '')}` : (clinic?.phone ? `https://wa.me/${clinic.phone.replace(/[^0-9]/g, '')}` : ''),
      telegram: sl?.telegram ? `https://t.me/${sl.telegram}` : '',
      instagram: sl?.instagram ? `https://instagram.com/${sl.instagram}` : '',
      facebook: sl?.facebook ? `https://facebook.com/${sl.facebook}` : '',
      googleMaps: sl?.googleMaps || '',
      waze: sl?.waze || '',
    };
  }, [clinic]);

  useDocumentMeta({
    title: clinic ? `${clinic.name} — ${clinic.specialty} | Clinic Link` : 'جارِ التحميل...',
    description: clinic?.description || '',
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'تم النسخ', description: `تم نسخ ${label} بنجاح` });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="size-10 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground">جارِ تحميل العيادة...</p>
        </div>
      </div>
    );
  }

  if (error || !clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md">
          <div className="size-20 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Building2 className="size-9 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold">{error || 'العيادة غير موجودة'}</h1>
          <p className="text-muted-foreground">تأكد من الرابط أو عد إلى الصفحة الرئيسية</p>
          <Link to="/">
            <Button>العودة للرئيسية</Button>
          </Link>
        </div>
      </div>
    );
  }

  const logoUrl = clinic.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinic.name)}&background=1E88E5&color=fff&size=200`;
  const coverUrl = clinic.cover_url || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&h=400&fit=crop';

  return (
    <div className="min-h-screen flex flex-col" dir="rtl">
      {/* Clinic Branded Header */}
      <ClinicHeader clinic={clinic} logoUrl={logoUrl} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative">
          <div className="h-48 sm:h-64 w-full overflow-hidden">
            <img src={coverUrl} alt={clinic.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
          </div>
          <div className="w-full px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <img src={logoUrl} alt="Logo" className="size-24 rounded-xl border-4 border-background shadow-lg object-cover" />
              <div className="flex-1 pt-2">
                <h1 className="text-2xl sm:text-3xl font-bold">{clinic.name}</h1>
                <p className="text-muted-foreground mt-1">{clinic.specialty}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <Badge variant="secondary" className="gap-1">
                    <MapPin className="size-3" />{clinic.city}
                  </Badge>
                  <Badge variant="outline" className={`${clinic.is_active ? 'text-green-600 border-green-200 bg-green-50 dark:bg-green-900/20' : 'text-red-600 border-red-200 bg-red-50'}`}>
                    {clinic.is_active ? 'نشطة' : 'مجمّدة'}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link to={`/clinic/${clinic.id}/lookup`}>
                  <Button variant="outline" size="lg" className="gap-2">
                    <Search className="size-4" />تحقق من حجزك
                  </Button>
                </Link>
                <Link to={`/clinic/${clinic.id}/book`}>
                  <Button size="lg" className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] gap-2">
                    <CalendarPlus className="size-4" />احجز موعد
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Content Grid */}
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-8 space-y-8">
              {/* About */}
              {clinic.description && (
                <section>
                  <h2 className="text-xl font-bold mb-3">عن العيادة</h2>
                  <p className="text-muted-foreground leading-relaxed">{clinic.description}</p>
                </section>
              )}

              {/* Services */}
              {services.length > 0 && (
                <section id="services">
                  <h2 className="text-xl font-bold mb-4">الخدمات المتاحة</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {services.map(service => (
                      <div key={service.id} className="p-4 rounded-xl border bg-card hover:shadow-md transition-shadow">
                        <div>
                          <h3 className="font-semibold text-sm">{service.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{service.description}</p>
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t">
                          <span className="text-sm font-semibold text-primary tabular-nums">{service.price_range}</span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="size-3" />{service.duration} دقيقة
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Doctors */}
              {doctors.length > 0 && (
                <section id="doctors">
                  <h2 className="text-xl font-bold mb-4">الفريق الطبي</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {doctors.map(doctor => (
                      <div
                        key={doctor.id}
                        className="flex gap-3 p-4 rounded-xl border bg-card hover:shadow-md transition-shadow cursor-pointer group"
                        onClick={() => navigate(`/doctor/${doctor.id}`)}
                      >
                        <img src={doctor.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=1E88E5&color=fff&size=200`} alt={doctor.name} className="size-14 rounded-xl object-cover shrink-0 group-hover:ring-2 ring-primary/30 transition-all" />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{doctor.name}</h3>
                          <p className="text-xs text-muted-foreground">{doctor.specialty}</p>
                          {doctor.sub_specialties && doctor.sub_specialties.length > 0 && (
                            <p className="text-[10px] text-muted-foreground mt-1 truncate">{doctor.sub_specialties.slice(0, 2).join(' • ')}</p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center gap-1">
                              <Star className="size-3 text-yellow-500 fill-yellow-500" />
                              <span className="text-xs font-medium tabular-nums">{doctor.rating_avg}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">({doctor.rating_count})</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}


              {reviews.length > 0 && (
                <section id="reviews">
                  <h2 className="text-xl font-bold mb-4">آراء المرضى</h2>
                  <div className="space-y-3">
                    {reviews.slice(0, 5).map(review => (
                      <div key={review.id} className="p-4 rounded-xl border bg-card">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">{review.patientName?.[0] || 'م'}</div>
                          <span className="font-medium text-sm">{review.patientName}</span>
                          <div className="flex gap-0.5 mr-auto">{Array.from({ length: Math.max(1, Number(review.rating || 0)) }).map((_, i) => <Star key={i} className="size-3 text-yellow-500 fill-yellow-500" />)}</div>
                        </div>
                        <p className="text-xs text-muted-foreground">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <div className="sticky top-20 space-y-4">
                {/* CTA Card */}
                <div className="p-5 rounded-xl border bg-card">
                  <h3 className="font-semibold mb-3">احجز موعدك الآن</h3>
                  <p className="text-sm text-muted-foreground mb-4">اختر الخدمة والطبيب المناسب واحجز موعدك بسهولة</p>
                  <Link to={`/clinic/${clinic.id}/book`}>
                    <Button className="w-full bg-gradient-to-l from-[#1E88E5] to-[#1565C0] gap-2">
                      <CalendarPlus className="size-4" />ابدأ الحجز
                    </Button>
                  </Link>
                </div>

                {/* Contact */}
                <div id="contact" className="p-5 rounded-xl border bg-card space-y-3">
                  <h3 className="font-semibold">معلومات التواصل</h3>
                  <div className="space-y-3 text-sm">
                    {clinic.phone && (
                      <div className="flex items-center justify-between gap-3">
                        <a href={`tel:${clinic.phone}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                          <Phone className="size-4 text-primary" />
                          <span dir="ltr">{clinic.phone}</span>
                        </a>
                        <Button variant="ghost" size="icon" className="size-7" onClick={() => copyToClipboard(clinic.phone!, 'الهاتف')}>
                          <Copy className="size-3" />
                        </Button>
                      </div>
                    )}
                    {clinic.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="size-4 text-primary" />
                        <a href={`mailto:${clinic.email}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                          {clinic.email}
                        </a>
                      </div>
                    )}
                    {(clinic.address || clinic.city) && (
                      <div className="flex items-center gap-2">
                        <MapPin className="size-4 text-primary" />
                        <span className="text-sm">{clinic.address || clinic.city}، العراق</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Social & Location */}
                {clinic && (
                  <div className="p-5 rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-base">تواصل مباشر</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <a href={socialLinks.telegram || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                        <Button
                          variant="ghost"
                          disabled={!socialLinks.telegram}
                          className={`w-full h-12 rounded-2xl border ${socialLinks.telegram ? 'border-[#0088cc] bg-[#0088cc] text-white hover:bg-[#0077b3]' : 'border-[#0088cc]/90 bg-[#0088cc]/70 text-white/100 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                        >
                          <SendIcon className="size-5" />
                          تلجرام
                        </Button>
                      </a>
                      <a href={socialLinks.whatsapp || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                        <Button
                          variant="ghost"
                          disabled={!socialLinks.whatsapp}
                          className={`w-full h-12 rounded-2xl border ${socialLinks.whatsapp ? 'border-[#25D366] bg-[#25D366] text-white hover:bg-[#1ebe56]' : 'border-[#25D366]/90 bg-[#25D366]/70 text-white/100 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                        >
                          <MessageCircle className="size-5" />
                          واتساب
                        </Button>
                      </a>
                      <a href={socialLinks.facebook || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                        <Button
                          variant="ghost"
                          disabled={!socialLinks.facebook}
                          className={`w-full h-12 rounded-2xl border ${socialLinks.facebook ? 'border-[#1877F2] bg-[#1877F2] text-white hover:bg-[#166fe4]' : 'border-[#1877F2]/90 bg-[#1877F2]/70 text-white/100 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                        >
                          <Facebook className="size-5" />
                          فيسبوك
                        </Button>
                      </a>
                      <a href={socialLinks.instagram || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                        <Button
                          variant="ghost"
                          disabled={!socialLinks.instagram}
                          className={`w-full h-12 rounded-2xl border ${socialLinks.instagram ? 'border-[#E1306C] bg-[#E1306C] text-white hover:bg-[#c72b61]' : 'border-[#E1306C]/90 bg-[#E1306C]/70 text-white/100 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                        >
                          <Instagram className="size-5" />
                          انستقرام
                        </Button>
                      </a>
                    </div>
                    <div className="mt-5 border-t border-slate-200 pt-4">
                      <p className="text-sm font-medium text-slate-500 mb-3">الموقع على الخريطة</p>
                      <div className="grid grid-cols-2 gap-3">
                        <a href={socialLinks.googleMaps || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                          <Button
                            variant="ghost"
                            disabled={!socialLinks.googleMaps}
                            className={`w-full h-12 rounded-2xl border ${socialLinks.googleMaps ? 'border-[#4285F4] bg-[#4285F4] text-white hover:bg-[#3578e3]' : 'border-[#4285F4]/90 bg-[#4285F4]/70 text-white/95 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                          >
                            <Map className="size-5" />
                            Google Maps
                          </Button>
                        </a>
                        <a href={socialLinks.waze || '#'} target="_blank" rel="noopener noreferrer" className="w-full">
                          <Button
                            variant="ghost"
                            disabled={!socialLinks.waze}
                            className={`w-full h-12 rounded-2xl border ${socialLinks.waze ? 'border-[#1BACF5] bg-[#1BACF5] text-white hover:bg-[#1795d9]' : 'border-[#1BACF5]/90 bg-[#1BACF5]/70 text-white/95 cursor-not-allowed disabled:opacity-100'} shadow-sm gap-2`}
                          >
                            <WazeIcon className="size-5" />
                            Waze
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Booking Lookup */}
                <div className="p-5 rounded-xl border bg-card">
                  <h3 className="font-semibold mb-2">تحقق من حجزك</h3>
                  <p className="text-xs text-muted-foreground mb-3">استعرض حالة موعدك أو حمّل رمز QR</p>
                  <Link to={`/clinic/${clinic.id}/lookup`}>
                    <Button variant="outline" className="w-full gap-2">
                      <Search className="size-4" />البحث عن حجز
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Clinic Chatbot */}
      <ClinicChatbot
        clinic={{
          id: clinic.id,
          name: clinic.name,
          slug: clinic.id,
          specialty: clinic.specialty,
          city: clinic.city,
          phone: clinic.phone || '',
          email: clinic.email || '',
          status: clinic.is_active ? 'active' : 'inactive',
          subscriptionTier: 'pro',
          heroTitle: '',
          heroSubtitle: '',
          aboutText: clinic.description || '',
          logoUrl: logoUrl,
          coverUrl: coverUrl,
        }}
        doctors={doctors.map(d => ({
          id: d.id,
          clinicId: d.clinic_id,
          name: d.name,
          specialty: d.specialty,
          subSpecialties: d.sub_specialties,
          certifications: d.certifications,
          bio: d.bio,
          avatarUrl: d.avatar_url || '',
          ratingAvg: Number(d.rating_avg),
          ratingCount: d.rating_count,
          status: d.status as 'available' | 'busy' | 'offline' | 'frozen',
          nextAvailable: '',
          services: d.services,
          schedule: d.schedule || [],
        }))}
        services={services.map(s => ({
          id: s.id,
          clinicId: s.clinic_id,
          name: s.name,
          type: s.type as 'consultation' | 'followup' | 'lab' | 'xray',
          description: s.description,
          priceRange: s.price_range,
          duration: s.duration,
          isActive: s.is_active,
          icon: s.icon,
        }))}
        workingHours={[{ day: 'السبت - الخميس', hours: '8:00 ص - 10:00 م' }, { day: 'الجمعة', hours: '4:00 م - 10:00 م' }]}
        socialLinks={socialLinks}
      />

      <button aria-label="العودة للأعلى" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="fixed bottom-5 left-5 z-40 size-10 rounded-full bg-primary text-white shadow-lg flex items-center justify-center hover:bg-primary/90"><ArrowUp className="size-4" /></button>

      {/* Footer */}
      <footer className="border-t bg-card/50 backdrop-blur-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img src={logoUrl} alt="" className="size-10 rounded-lg object-cover border" />
                <div>
                  <h3 className="font-bold text-sm">{clinic.name}</h3>
                  <p className="text-xs text-muted-foreground">{clinic.specialty}</p>
                </div>
              </div>
              {clinic.description && (
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{clinic.description}</p>
              )}
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-sm">روابط سريعة</h4>
              <div className="space-y-2">
                <Link to={`/clinic/${clinic.id}/book`} className="text-xs text-muted-foreground hover:text-primary transition-colors block">احجز موعد</Link>
                <Link to={`/clinic/${clinic.id}/lookup`} className="text-xs text-muted-foreground hover:text-primary transition-colors block">تحقق من حجزك</Link>
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-sm">تواصل معنا</h4>
              <div className="space-y-2">
                {clinic.phone && (
                  <a href={`tel:${clinic.phone}`} className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-2">
                    <Phone className="size-3" /><span dir="ltr">{clinic.phone}</span>
                  </a>
                )}
                {clinic.email && (
                  <a href={`mailto:${clinic.email}`} className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-2">
                    <Mail className="size-3" />{clinic.email}
                  </a>
                )}
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <MapPin className="size-3" />{clinic.city}، العراق
                </p>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t text-center">
            <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} {clinic.name}. جميع الحقوق محفوظة.</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">مدعوم بواسطة Clinic Link</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ClinicHeader({ clinic, logoUrl }: { clinic: Clinic; logoUrl: string }) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to={`/clinic/${clinic.id}`} className="flex items-center gap-3">
            <img src={logoUrl} alt={clinic.name} className="size-10 rounded-lg object-cover border shadow-sm" />
            <div className="hidden sm:block">
              <span className="font-bold text-base text-foreground leading-none block">{clinic.name}</span>
              <span className="text-[11px] text-muted-foreground">{clinic.specialty}</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <a href="#services" className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">الخدمات</a>
            <a href="#doctors" className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">الأطباء</a>
            <a href="#reviews" className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">التقييمات</a>
            <a href="#contact" className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">تواصل</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/"><Button variant="ghost" size="sm" className="hidden sm:inline-flex text-xs">الرئيسية</Button></Link>
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-9">
              {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </Button>
            <Link to={`/clinic/${clinic.id}/lookup`}>
              <Button variant="outline" size="sm" className="hidden sm:inline-flex gap-1.5 text-xs">
                <Search className="size-3.5" />تحقق من حجزك
              </Button>
            </Link>
            <Link to={`/clinic/${clinic.id}/book`}>
              <Button size="sm" className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] gap-1.5 text-xs">
                <CalendarPlus className="size-3.5" />احجز الآن
              </Button>
            </Link>
            <Button variant="ghost" size="icon" className="md:hidden size-9" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden pb-4 pt-2 border-t animate-in fade-in slide-in-from-top-1">
            <div className="flex flex-col gap-1">
              <a href="#services" className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>الخدمات</a>
              <a href="#doctors" className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>الأطباء</a>
              <a href="#contact" className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>تواصل</a>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}

function WazeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M12 2.5C7.305 2.5 3.5 6.305 3.5 11c0 2.95 1.66 5.59 4.23 6.94l.16.1-.42 1.26a.75.75 0 0 0 1.4.52l.47-1.4a7.39 7.39 0 0 0 6.38 0l.47 1.4a.75.75 0 1 0 1.4-.52l-.42-1.26.16-.1A7.498 7.498 0 0 0 20.5 11c0-4.695-3.805-8.5-8.5-8.5Zm0 3.5c1.4 0 2.5 1.1 2.5 2.5 0 .31-.06.61-.18.88-.2.46-.64.77-1.14.77h-.54c-.27 0-.52-.11-.7-.3a.993.993 0 0 0-.7-.3H11c-.55 0-1 .45-1 1v.5c0 .55.45 1 1 1h.5a.75.75 0 0 1 .75.75v.25c0 .31-.19.58-.47.68a4.492 4.492 0 0 1-1.82.32 4.5 4.5 0 1 1 4.5-4.5Zm-2 4.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0Zm3.5-3.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-5 0a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm2.5 1.75c.97 0 1.75.78 1.75 1.75S14.47 14 13.5 14 11.75 13.22 11.75 12.25 12.53 10.75 13.5 10.75Z" />
    </svg>
  );
}
