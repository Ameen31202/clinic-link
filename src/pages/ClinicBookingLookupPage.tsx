import { useState, useMemo, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Search, CalendarDays, Clock, CheckCircle2, XCircle, QrCode,
  RotateCcw, ClipboardList, History,
  ArrowRight, Phone, User, RefreshCw, Loader2, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type Clinic, type DbAppointment, type DbDoctor, type DbService } from '@/lib/clinicService';
import PhoneInput from '@/components/features/PhoneInput';
import { usePhoneInput } from '@/hooks/usePhoneInput';

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  pending: { label: 'بانتظار التأكيد', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
  confirmed: { label: 'مؤكد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: CheckCircle2 },
  checked_in: { label: 'وصل', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300', icon: CheckCircle2 },
  in_consultation: { label: 'في الكشف', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: ClipboardList },
  completed: { label: 'مكتمل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  rescheduled: { label: 'أُعيد جدولته', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: RotateCcw },
  no_show: { label: 'لم يحضر', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: XCircle },
};

export default function ClinicBookingLookupPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();

  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [services, setServices] = useState<DbService[]>([]);
  const [pageLoading, setPageLoading] = useState(true);

  const [searchMethod, setSearchMethod] = useState<'reference' | 'phone'>('reference');
  const [searchInput, setSearchInput] = useState('');
  const phoneSearch = usePhoneInput();
  const [foundAppointments, setFoundAppointments] = useState<DbAppointment[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    if (slug) loadClinicData(slug);
  }, [slug]);

  const loadClinicData = async (clinicId: string) => {
    setPageLoading(true);
    try {
      const clinicData = await clinicService.getClinicById(clinicId);
      if (clinicData) {
        setClinic(clinicData);
        const [docsData, svcsData] = await Promise.all([
          clinicService.getDoctors(clinicData.id),
          clinicService.getServices(clinicData.id),
        ]);
        setDoctors(docsData);
        setServices(svcsData);
      }
    } catch (err) {
      console.error('Error loading clinic:', err);
    } finally {
      setPageLoading(false);
    }
  };

  const handleSearch = async () => {
    if (searchMethod === 'phone') {
      const result = phoneSearch.validate();
      if (!result.isValid) {
        toast({ variant: 'destructive', title: 'خطأ', description: result.errorMessage });
        return;
      }
    } else if (!searchInput.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل رقم المرجع' });
      return;
    }

    if (!slug) return;
    setIsSearching(true);

    try {
      let results: DbAppointment[] = [];

      if (searchMethod === 'reference') {
        results = await clinicService.lookupAppointments(clinic?.id || slug, { reference: searchInput.trim() });
      } else {
        const searchDigits = phoneSearch.rawDigits;
        results = await clinicService.lookupAppointments(clinic?.id || slug, { phone: phoneSearch.displayValue || searchDigits });
      }

      setFoundAppointments(results);

      if (results.length === 0) {
        toast({ variant: 'destructive', title: 'لم يتم العثور على حجوزات', description: 'تأكد من صحة البيانات المدخلة' });
      }
    } catch (err) {
      console.error('Error searching appointments:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل البحث. حاول مرة أخرى.' });
    } finally {
      setIsSearching(false);
    }
  };

  const upcomingAppointments = useMemo(() => {
    if (!foundAppointments) return [];
    return foundAppointments.filter(a =>
      ['pending', 'confirmed', 'checked_in', 'in_consultation'].includes(a.status)
    );
  }, [foundAppointments]);

  const pastAppointments = useMemo(() => {
    if (!foundAppointments) return [];
    return foundAppointments.filter(a =>
      ['completed', 'cancelled', 'rescheduled', 'no_show'].includes(a.status)
    );
  }, [foundAppointments]);

  const resetSearch = () => {
    setFoundAppointments(null);
    setSearchInput('');
    phoneSearch.reset();
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="size-10 text-primary animate-spin mx-auto" />
          <p className="text-muted-foreground">جارِ التحميل...</p>
        </div>
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Building2 className="size-12 text-muted-foreground mx-auto" />
          <h1 className="text-xl font-bold">العيادة غير موجودة</h1>
          <Link to="/"><Button>العودة للرئيسية</Button></Link>
        </div>
      </div>
    );
  }

  const logoUrl = clinic.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinic.name)}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30" dir="rtl">
      {/* Mini Header */}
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
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8 text-center">
            <p className="text-muted-foreground text-sm">تحقق من حالة حجزك أو حمّل رمز QR</p>
          </div>

          {/* Search Section */}
          {!foundAppointments && (
            <div className="animate-in fade-in slide-in-from-bottom-2">
              <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm">
                <div className="text-center mb-6">
                  <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Search className="size-6 text-primary" />
                  </div>
                  <h2 className="text-lg font-bold">البحث عن حجزك</h2>
                  <p className="text-sm text-muted-foreground mt-1">أدخل رقم المرجع أو رقم جوالك</p>
                </div>

                {/* Search Method Toggle */}
                <div className="flex gap-2 p-1 rounded-lg bg-muted mb-5 max-w-sm mx-auto">
                  <button
                    onClick={() => setSearchMethod('reference')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors ${
                      searchMethod === 'reference' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    <ClipboardList className="size-3.5" />
                    رقم المرجع
                  </button>
                  <button
                    onClick={() => setSearchMethod('phone')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors ${
                      searchMethod === 'phone' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    <Phone className="size-3.5" />
                    رقم الجوال
                  </button>
                </div>

                {/* Search Input */}
                <div className="max-w-md mx-auto space-y-4">
                  {searchMethod === 'reference' ? (
                    <div className="space-y-2">
                      <Label className="text-sm">رقم المرجع</Label>
                      <Input
                        placeholder="مثال: CL-XXXXXXXX"
                        dir="ltr"
                        className="text-left text-base h-12"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                      />
                    </div>
                  ) : (
                    <PhoneInput
                      id="lookup-phone"
                      label="رقم الجوال"
                      value={phoneSearch.displayValue}
                      onChange={phoneSearch.handleChange}
                      onBlur={phoneSearch.handleBlur}
                      error={phoneSearch.error}
                      isValid={phoneSearch.isValid}
                      isTouched={phoneSearch.isTouched}
                    />
                  )}
                  <Button
                    className="w-full h-12 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-base"
                    onClick={handleSearch}
                    disabled={isSearching}
                  >
                    {isSearching ? (
                      <RefreshCw className="size-4 animate-spin ml-2" />
                    ) : (
                      <Search className="size-4 ml-2" />
                    )}
                    {isSearching ? 'جارِ البحث...' : 'بحث'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Results Section */}
          {foundAppointments && (
            <div className="animate-in fade-in slide-in-from-bottom-2 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="sm" onClick={resetSearch} className="gap-1.5">
                    <ArrowRight className="size-4" />
                    بحث جديد
                  </Button>
                  <Badge variant="secondary" className="text-xs">
                    {foundAppointments.length} حجز
                  </Badge>
                </div>
                {foundAppointments.length > 0 && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <User className="size-3" />
                    <span>{foundAppointments[0]?.patient_name}</span>
                  </div>
                )}
              </div>

              {/* Tabs */}
              <div className="flex gap-2 p-1 rounded-lg bg-muted">
                <button
                  onClick={() => setActiveTab('upcoming')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'upcoming' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <CalendarDays className="size-4" />
                  القادمة ({upcomingAppointments.length})
                </button>
                <button
                  onClick={() => setActiveTab('past')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'past' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <History className="size-4" />
                  السابقة ({pastAppointments.length})
                </button>
              </div>

              {/* Appointments List */}
              <div className="space-y-4">
                {activeTab === 'upcoming' && (
                  upcomingAppointments.length > 0 ? (
                    upcomingAppointments.map(apt => (
                      <AppointmentCard key={apt.id} appointment={apt} doctors={doctors} services={services} />
                    ))
                  ) : (
                    <EmptyState title="لا توجد مواعيد قادمة" description="جميع حجوزاتك إما مكتملة أو ملغية" />
                  )
                )}
                {activeTab === 'past' && (
                  pastAppointments.length > 0 ? (
                    pastAppointments.map(apt => (
                      <AppointmentCard key={apt.id} appointment={apt} doctors={doctors} services={services} />
                    ))
                  ) : (
                    <EmptyState title="لا توجد زيارات سابقة" description="لم تقم بأي زيارات سابقة بعد" />
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t py-4 text-center">
        <p className="text-xs text-muted-foreground">
          <Link to={`/clinic/${slug}`} className="text-primary hover:underline">{clinic.name}</Link> — مدعومة بـ <Link to="/" className="text-primary hover:underline">Clinic Link</Link>
        </p>
      </footer>
    </div>
  );
}

function AppointmentCard({
  appointment,
  doctors,
  services,
}: {
  appointment: DbAppointment;
  doctors: DbDoctor[];
  services: DbService[];
}) {
  const doctor = doctors.find(d => d.id === appointment.doctor_id);
  const service = services.find(s => s.id === appointment.service_id);
  const status = STATUS_MAP[appointment.status] || STATUS_MAP.pending;
  const StatusIcon = status.icon;

  const dateObj = new Date(appointment.datetime);
  const dateStr = dateObj.toLocaleDateString('ar-SA', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  const timeStr = dateObj.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });

  const avatarUrl = doctor?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor?.name || 'D')}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="p-5 rounded-xl border bg-card hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <Badge variant="secondary" className={`gap-1 text-xs px-2 py-0.5 ${status.color}`}>
          <StatusIcon className="size-3" />
          {status.label}
        </Badge>
        <span className="text-xs font-mono text-muted-foreground">{appointment.reference_number}</span>
      </div>

      <div className="flex gap-4">
        <img
          src={avatarUrl}
          alt={doctor?.name || ''}
          className="size-14 rounded-xl object-cover shrink-0 hidden sm:block"
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm">{doctor?.name || 'طبيب غير محدد'}</h3>
          <p className="text-xs text-muted-foreground">{doctor?.specialty || ''}{service ? ` — ${service.name}` : ''}</p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
            <div className="flex items-center gap-1.5 text-xs">
              <CalendarDays className="size-3 text-primary" />
              <span className="tabular-nums">{dateStr}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <Clock className="size-3 text-primary" />
              <span className="tabular-nums">{timeStr}</span>
            </div>
            {appointment.qr_token && (
              <div className="flex items-center gap-1.5 text-xs">
                <QrCode className="size-3 text-primary" />
                <span className="font-mono">{appointment.qr_token}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-3 border-t">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <User className="size-3" />
          <span>{appointment.patient_name}</span>
        </div>
        <span className="text-muted-foreground">•</span>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Phone className="size-3" />
          <span dir="ltr" className="tabular-nums">{appointment.patient_phone}</span>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="text-center py-12 rounded-xl border bg-card">
      <div className="size-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
        <CalendarDays className="size-6 text-muted-foreground" />
      </div>
      <h3 className="font-semibold text-muted-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </div>
  );
}
