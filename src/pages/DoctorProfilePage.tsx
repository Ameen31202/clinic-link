import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, Calendar, Award, GraduationCap, Stethoscope, MapPin, Phone, ArrowRight, Users, Briefcase, CalendarDays, MessageCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { clinicService, type Clinic, type DbDoctor, type DbService, type PublicReview } from '@/lib/clinicService';

const DAYS_AR: Record<string, string> = { sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت' };

export default function DoctorProfilePage() {
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'about' | 'schedule' | 'reviews'>('about');
  const [doctor, setDoctor] = useState<DbDoctor | null>(null);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [services, setServices] = useState<DbService[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!doctorId) return;
    setLoading(true);
    clinicService.getDoctorProfile(doctorId)
      .then(data => { setDoctor(data.doctor); setClinic(data.clinic); setServices(data.services || []); setReviews(data.reviews || []); })
      .catch(() => setDoctor(null))
      .finally(() => setLoading(false));
  }, [doctorId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center" dir="rtl"><Loader2 className="size-8 animate-spin text-primary" /><span className="mr-3 text-muted-foreground">جارِ تحميل الطبيب من MySQL...</span></div>;
  if (!doctor) return <div className="min-h-screen flex items-center justify-center" dir="rtl"><div className="text-center space-y-4"><Users className="size-10 mx-auto text-muted-foreground" /><h2 className="text-xl font-bold">الطبيب غير موجود</h2><Button onClick={() => navigate(-1)} variant="outline" className="gap-2"><ArrowRight className="size-4" />العودة</Button></div></div>;

  const clinicPath = clinic ? `/clinic/${clinic.id}` : '/';
  const avatar = doctor.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur"><div className="w-full px-4 sm:px-6 h-14 flex items-center justify-between"><Link to={clinicPath} className="font-bold text-sm">{clinic?.name || 'العيادة'}</Link><div className="flex gap-2"><Link to="/"><Button variant="ghost" size="sm">الرئيسية</Button></Link><Button variant="outline" size="sm" onClick={() => navigate(-1)} className="gap-1"><ArrowRight className="size-3" />رجوع</Button></div></div></header>
      <section className="relative bg-gradient-to-bl from-[#1E88E5]/10 via-background to-[#4CAF50]/5 py-10"><div className="max-w-5xl mx-auto px-4 sm:px-6"><div className="flex flex-col md:flex-row gap-6 items-start"><img src={avatar} alt={doctor.name} className="size-36 md:size-44 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-xl" /><div className="flex-1 space-y-4"><div><h1 className="text-2xl md:text-3xl font-bold">{doctor.name}</h1><div className="flex items-center gap-3 mt-2 flex-wrap"><Badge variant="secondary" className="gap-1.5 text-xs px-3 py-1"><Stethoscope className="size-3" />{doctor.specialty}</Badge><div className="flex items-center gap-1"><Star className="size-4 text-yellow-500 fill-yellow-500" /><span className="font-bold text-sm">{Number(doctor.rating_avg || 0).toFixed(1)}</span><span className="text-xs text-muted-foreground">({doctor.rating_count} تقييم)</span></div>{clinic && <div className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-3.5" />{clinic.city}، العراق</div>}</div></div>{doctor.sub_specialties?.length > 0 && <div className="flex flex-wrap gap-2">{doctor.sub_specialties.map(sub => <Badge key={sub} variant="outline" className="text-xs px-2.5 py-1 gap-1.5 bg-purple-50 border-purple-200 text-purple-700"><GraduationCap className="size-3" />{sub}</Badge>)}</div>}<p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">{doctor.bio || 'لم يتم إضافة نبذة للطبيب بعد.'}</p><div className="flex items-center gap-3 pt-2 flex-wrap"><Button className="gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]" onClick={() => clinic && navigate(`/clinic/${clinic.id}/book`)}><CalendarDays className="size-4" />احجز موعد الآن</Button>{clinic?.phone && <Button variant="outline" className="gap-2" asChild><a href={`https://wa.me/${clinic.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />واتساب</a></Button>}</div></div></div></div></section>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8"><div className="flex gap-1 p-1 rounded-xl bg-muted mb-8 overflow-x-auto">{([{ key: 'about', label: 'نبذة وخدمات', icon: Briefcase }, { key: 'schedule', label: 'الجدول الزمني', icon: Calendar }, { key: 'reviews', label: `التقييمات (${reviews.length})`, icon: Star }] as const).map(tab => { const Icon = tab.icon; return <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${activeTab === tab.key ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}><Icon className="size-4" />{tab.label}</button>; })}</div>
        {activeTab === 'about' && <div className="grid grid-cols-1 lg:grid-cols-3 gap-8"><div className="lg:col-span-2 space-y-8">{doctor.certifications?.length > 0 && <div><h2 className="text-lg font-bold flex items-center gap-2 mb-4"><Award className="size-5 text-purple-500" />الشهادات والمؤهلات</h2><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{doctor.certifications.map((cert, idx) => <div key={idx} className="flex items-start gap-3 p-4 rounded-xl border bg-gradient-to-l from-purple-50/50 to-transparent"><GraduationCap className="size-4 text-purple-600 mt-1" /><p className="text-sm leading-relaxed">{cert}</p></div>)}</div></div>}<div><h2 className="text-lg font-bold flex items-center gap-2 mb-4"><Stethoscope className="size-5 text-primary" />الخدمات</h2>{services.length ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{services.map(s => <div key={s.id} className="p-4 rounded-xl border"><p className="font-medium text-sm">{s.name}</p><p className="text-xs text-muted-foreground mt-1">{s.price_range || 'السعر يحدد في العيادة'}</p></div>)}</div> : <Empty message="لا توجد خدمات مرتبطة بهذا الطبيب بعد" />}</div></div><aside className="space-y-4"><div className="p-5 rounded-xl border bg-card"><h3 className="font-semibold mb-3">معلومات العيادة</h3><p className="text-sm">{clinic?.name}</p>{clinic?.phone && <p className="text-xs text-muted-foreground mt-2 flex gap-2"><Phone className="size-3" />{clinic.phone}</p>}</div></aside></div>}
        {activeTab === 'schedule' && <div className="space-y-3">{doctor.schedule?.length ? doctor.schedule.map(slot => <div key={slot.day} className="p-4 rounded-xl border flex items-center justify-between"><span className="font-medium">{DAYS_AR[slot.day] || slot.day}</span><span className="text-sm text-muted-foreground">{slot.isActive ? `${slot.startTime} - ${slot.endTime}` : 'إجازة'}</span></div>) : <Empty message="لا يوجد جدول مضاف لهذا الطبيب" />}</div>}
        {activeTab === 'reviews' && <div className="space-y-3">{reviews.length ? reviews.map(r => <div key={r.id} className="p-4 rounded-xl border bg-card"><div className="flex items-center gap-2 mb-2"><span className="font-medium text-sm">{r.patientName}</span><div className="flex gap-0.5 mr-auto">{Array.from({ length: Math.max(1, r.rating) }).map((_, i) => <Star key={i} className="size-3 text-yellow-500 fill-yellow-500" />)}</div></div><p className="text-xs text-muted-foreground">{r.comment}</p></div>) : <Empty message="لا توجد تقييمات حقيقية بعد" />}</div>}
      </section>
    </div>
  );
}

function Empty({ message }: { message: string }) { return <div className="p-8 rounded-xl border border-dashed text-center text-sm text-muted-foreground">{message}</div>; }
