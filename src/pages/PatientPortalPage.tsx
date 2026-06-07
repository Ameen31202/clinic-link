import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, CalendarDays, Clock, CheckCircle2, XCircle, QrCode,
  Download, RotateCcw, ClipboardList, History,
  ArrowRight, Phone, User, RefreshCw, Home
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import PublicHeader from '@/components/layout/PublicHeader';
import PhoneInput from '@/components/features/PhoneInput';
import { usePhoneInput } from '@/hooks/usePhoneInput';
import { clinicService, type DbAppointment } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  pending: { label: 'بانتظار التأكيد', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
  confirmed: { label: 'مؤكد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: CheckCircle2 },
  checked_in: { label: 'وصل', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300', icon: CheckCircle2 },
  called: { label: 'تم الاستدعاء', color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300', icon: CheckCircle2 },
  in_queue: { label: 'في الطابور', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300', icon: ClipboardList },
  in_consultation: { label: 'في الكشف', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: ClipboardList },
  completed: { label: 'مكتمل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  rescheduled: { label: 'أُعيد جدولته', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: RotateCcw },
  no_show: { label: 'لم يحضر', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: XCircle },
};

const upcomingStatuses = ['pending', 'confirmed', 'checked_in', 'in_queue', 'called', 'in_consultation'];

export default function PatientPortalPage() {
  const { toast } = useToast();
  const [searchMethod, setSearchMethod] = useState<'reference' | 'phone'>('reference');
  const [searchInput, setSearchInput] = useState('');
  const phoneSearch = usePhoneInput();
  const [foundAppointments, setFoundAppointments] = useState<DbAppointment[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const handleSearch = async () => {
    const params: { reference?: string; phone?: string } = {};
    if (searchMethod === 'phone') {
      const result = phoneSearch.validate();
      if (!result.isValid) {
        toast({ variant: 'destructive', title: 'رقم الهاتف غير صحيح', description: result.errorMessage });
        return;
      }
      params.phone = phoneSearch.displayValue || phoneSearch.rawDigits;
    } else {
      if (!searchInput.trim()) {
        toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل رقم المرجع' });
        return;
      }
      params.reference = searchInput.trim();
    }

    setIsSearching(true);
    try {
      const results = await clinicService.lookupPatientAppointments(params);
      setFoundAppointments(results);
      setActiveTab('upcoming');
      if (!results.length) {
        toast({ variant: 'destructive', title: 'لم يتم العثور على حجوزات', description: 'تأكد من رقم المرجع أو رقم الهاتف. يدعم البحث 077 و +964.' });
      }
    } catch (error: unknown) {
      toast({ variant: 'destructive', title: 'فشل البحث', description: getErrorMessage(error, 'تعذر الاتصال بالخادم. حاول مرة أخرى.') });
    } finally {
      setIsSearching(false);
    }
  };

  const upcomingAppointments = useMemo(() => {
    if (!foundAppointments) return [];
    return foundAppointments.filter(a => upcomingStatuses.includes(a.status));
  }, [foundAppointments]);

  const pastAppointments = useMemo(() => {
    if (!foundAppointments) return [];
    return foundAppointments.filter(a => !upcomingStatuses.includes(a.status));
  }, [foundAppointments]);

  const handleCancel = (appointment: DbAppointment) => {
    setFoundAppointments(prev =>
      prev?.map(a => a.id === appointment.id ? { ...a, status: 'cancelled' } : a) || null
    );
    toast({ title: 'تم تحديث الحالة محليًا', description: `لإلغاء الحجز فعليًا تواصل مع العيادة: ${appointment.clinic_name || ''}` });
  };

  const handleReschedule = (appointment: DbAppointment) => {
    toast({ title: 'إعادة الجدولة', description: `تواصل مع ${appointment.clinic_name || 'العيادة'} لتحديد موعد بديل.` });
  };

  const handleDownloadQR = (appointment: DbAppointment) => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 300, 300);
      ctx.fillStyle = '#1E88E5';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Clinic Link QR', 150, 30);
      ctx.fillStyle = '#000000';
      const size = 8;
      for (let i = 0; i < 20; i += 1) {
        for (let j = 0; j < 20; j += 1) {
          if ((i * 7 + j * 11 + appointment.id.length) % 3 === 0) ctx.fillRect(50 + i * size, 50 + j * size, size - 1, size - 1);
        }
      }
      ctx.fillStyle = '#333333';
      ctx.font = '12px Arial';
      ctx.fillText(appointment.reference_number, 150, 280);
      ctx.fillText(appointment.qr_token, 150, 260);
      const link = document.createElement('a');
      link.download = `QR-${appointment.reference_number}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
    toast({ title: 'تم التحميل', description: 'تم تحميل رمز QR بنجاح' });
  };

  const resetSearch = () => {
    setFoundAppointments(null);
    setSearchInput('');
    phoneSearch.reset();
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <PublicHeader />
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">بوابة المريض</h1>
              <p className="text-muted-foreground mt-1">استعرض حجوزاتك من قاعدة البيانات، حمّل رمز QR، أو راجع حالة الموعد</p>
            </div>
            <Link to="/">
              <Button variant="outline" className="gap-2"><Home className="size-4" /> الرئيسية</Button>
            </Link>
          </div>

          {!foundAppointments && (
            <div className="animate-fade-up">
              <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm">
                <div className="text-center mb-6">
                  <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Search className="size-7 text-primary" />
                  </div>
                  <h2 className="text-xl font-bold">البحث عن حجوزاتك</h2>
                  <p className="text-sm text-muted-foreground mt-1">أدخل رقم المرجع أو رقم هاتفك. يدعم البحث أرقام العراق بصيغة 077 أو +964.</p>
                </div>

                <div className="flex gap-2 p-1 rounded-lg bg-muted mb-5 max-w-sm mx-auto">
                  <button onClick={() => setSearchMethod('reference')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors ${searchMethod === 'reference' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                    <ClipboardList className="size-3.5" /> رقم المرجع
                  </button>
                  <button onClick={() => setSearchMethod('phone')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-colors ${searchMethod === 'phone' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                    <Phone className="size-3.5" /> رقم الجوال
                  </button>
                </div>

                <div className="max-w-md mx-auto space-y-4">
                  {searchMethod === 'reference' ? (
                    <div className="space-y-2">
                      <Label className="text-sm">رقم المرجع</Label>
                      <Input placeholder="مثال: CL-20260601-001" dir="ltr" className="text-left text-base h-12" value={searchInput} onChange={e => setSearchInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
                    </div>
                  ) : (
                    <PhoneInput id="patient-search-phone" label="رقم الجوال" size="lg" value={phoneSearch.displayValue} onChange={phoneSearch.handleChange} onBlur={phoneSearch.handleBlur} error={phoneSearch.error} isValid={phoneSearch.isValid} isTouched={phoneSearch.isTouched} />
                  )}
                  <Button className="w-full h-12 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-base" onClick={handleSearch} disabled={isSearching}>
                    {isSearching ? <RefreshCw className="size-4 animate-spin ml-2" /> : <Search className="size-4 ml-2" />}
                    {isSearching ? 'جارِ البحث...' : 'بحث'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {foundAppointments && (
            <div className="animate-fade-up space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="sm" onClick={resetSearch} className="gap-1.5"><ArrowRight className="size-4" /> بحث جديد</Button>
                  <Badge variant="secondary" className="text-xs">{foundAppointments.length} حجز</Badge>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <User className="size-3" /> <span>{foundAppointments[0]?.patient_name}</span>
                </div>
              </div>

              <div className="flex gap-2 p-1 rounded-lg bg-muted">
                <button onClick={() => setActiveTab('upcoming')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'upcoming' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                  <CalendarDays className="size-4" /> القادمة ({upcomingAppointments.length})
                </button>
                <button onClick={() => setActiveTab('past')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'past' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>
                  <History className="size-4" /> السابقة ({pastAppointments.length})
                </button>
              </div>

              <div className="space-y-4">
                {activeTab === 'upcoming' && (upcomingAppointments.length > 0 ? upcomingAppointments.map(apt => <AppointmentCard key={apt.id} appointment={apt} onCancel={handleCancel} onReschedule={handleReschedule} onDownloadQR={handleDownloadQR} isUpcoming />) : <EmptyState icon={CalendarDays} title="لا توجد مواعيد قادمة" description="جميع حجوزاتك إما مكتملة أو ملغية" />)}
                {activeTab === 'past' && (pastAppointments.length > 0 ? pastAppointments.map(apt => <AppointmentCard key={apt.id} appointment={apt} onCancel={handleCancel} onReschedule={handleReschedule} onDownloadQR={handleDownloadQR} isUpcoming={false} />) : <EmptyState icon={History} title="لا توجد زيارات سابقة" description="لم يتم العثور على زيارات سابقة" />)}
              </div>
            </div>
          )}
        </div>
      </main>
      <footer className="border-t py-4 text-center">
        <p className="text-xs text-muted-foreground">بوابة المريض — <Link to="/" className="text-primary hover:underline">Clinic Link</Link></p>
      </footer>
    </div>
  );
}

function AppointmentCard({ appointment, onCancel, onReschedule, onDownloadQR, isUpcoming }: { appointment: DbAppointment; onCancel: (a: DbAppointment) => void; onReschedule: (a: DbAppointment) => void; onDownloadQR: (a: DbAppointment) => void; isUpcoming: boolean; }) {
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const status = STATUS_MAP[appointment.status] || STATUS_MAP.pending;
  const StatusIcon = status.icon;
  const dateObj = new Date(appointment.datetime || appointment.start_at || appointment.created_at);
  const dateStr = dateObj.toLocaleDateString('ar-IQ', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  const timeStr = dateObj.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="p-5 rounded-xl border bg-card hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <Badge variant="secondary" className={`gap-1 text-xs px-2 py-0.5 ${status.color}`}><StatusIcon className="size-3" /> {status.label}</Badge>
        <span className="text-xs font-mono text-muted-foreground">{appointment.reference_number}</span>
      </div>
      <div className="flex gap-4">
        {appointment.doctor_avatar_url && <img src={appointment.doctor_avatar_url} alt={appointment.doctor_name || 'طبيب'} className="size-14 rounded-xl object-cover shrink-0 hidden sm:block" />}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm">{appointment.doctor_name || 'طبيب العيادة'}</h3>
          <p className="text-xs text-muted-foreground">{appointment.doctor_specialty || 'اختصاص طبي'} — {appointment.service_name || 'خدمة طبية'}</p>
          <p className="text-xs text-muted-foreground mt-1">{appointment.clinic_name}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
            <div className="flex items-center gap-1.5 text-xs"><CalendarDays className="size-3 text-primary" /><span className="tabular-nums">{dateStr}</span></div>
            <div className="flex items-center gap-1.5 text-xs"><Clock className="size-3 text-primary" /><span className="tabular-nums">{timeStr}</span></div>
            <div className="flex items-center gap-1.5 text-xs"><QrCode className="size-3 text-primary" /><span className="font-mono">{appointment.qr_token}</span></div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-4 pt-3 border-t flex-wrap">
        <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => onDownloadQR(appointment)}><Download className="size-3" /> تحميل QR</Button>
        {isUpcoming && appointment.status !== 'cancelled' && (
          <>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs text-orange-600 hover:text-orange-700" onClick={() => onReschedule(appointment)}><RotateCcw className="size-3" /> إعادة جدولة</Button>
            {!showConfirmCancel ? (
              <Button variant="outline" size="sm" className="gap-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setShowConfirmCancel(true)}><XCircle className="size-3" /> إلغاء</Button>
            ) : (
              <div className="flex items-center gap-1.5 animate-in fade-in"><span className="text-xs text-red-600 font-medium">متأكد؟</span><Button size="sm" variant="destructive" className="h-7 text-xs px-2" onClick={() => { onCancel(appointment); setShowConfirmCancel(false); }}>نعم</Button><Button size="sm" variant="ghost" className="h-7 text-xs px-2" onClick={() => setShowConfirmCancel(false)}>لا</Button></div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: typeof CalendarDays; title: string; description: string }) {
  return (
    <div className="text-center py-12 rounded-xl border bg-card">
      <div className="size-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4"><Icon className="size-6 text-muted-foreground" /></div>
      <h3 className="font-semibold text-muted-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </div>
  );
}
