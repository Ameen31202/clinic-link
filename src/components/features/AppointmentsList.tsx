import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Clock, CheckCircle2, XCircle, UserCheck, Search,
  Filter, CalendarDays, MoreHorizontal, Phone,
  CalendarClock, Eye, X,
  FileSpreadsheet, Stethoscope, Ban, UserX, ClipboardCheck,
  Plus, CalendarPlus, Megaphone, Loader2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbAppointment, type DbDoctor, type DbService } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

type AppointmentStatus = 'pending' | 'confirmed' | 'checked_in' | 'in_consultation' | 'completed' | 'cancelled' | 'rescheduled' | 'no_show';

const statusConfig: Record<AppointmentStatus, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
  confirmed: { label: 'مؤكد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: CheckCircle2 },
  checked_in: { label: 'وصل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: UserCheck },
  in_consultation: { label: 'في الكشف', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: Stethoscope },
  completed: { label: 'مكتمل', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300', icon: ClipboardCheck },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  rescheduled: { label: 'مؤجّل', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300', icon: CalendarClock },
  no_show: { label: 'لم يحضر', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: UserX },
};

const STATUS_FLOW: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ['confirmed', 'cancelled', 'rescheduled'],
  confirmed: ['checked_in', 'cancelled', 'rescheduled', 'no_show'],
  checked_in: ['in_consultation', 'cancelled', 'no_show'],
  in_consultation: ['completed', 'cancelled'],
  completed: [],
  cancelled: ['pending'],
  rescheduled: ['confirmed', 'cancelled'],
  no_show: ['pending', 'cancelled'],
};

function formatDate(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

export default function AppointmentsList() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<DbAppointment[]>([]);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [services, setServices] = useState<DbService[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'name'>('date-desc');
  const [showActions, setShowActions] = useState<string | null>(null);
  const [showAddManual, setShowAddManual] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [selectedApt, setSelectedApt] = useState<DbAppointment | null>(null);

  // Manual add state
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualDoctor, setManualDoctor] = useState('');
  const [manualService, setManualService] = useState('');
  const [manualDate, setManualDate] = useState('');
  const [manualTime, setManualTime] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualStatus, setManualStatus] = useState<AppointmentStatus>('confirmed');
  const [saving, setSaving] = useState(false);

  // Reschedule state
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  // Cancel state
  const [cancelReason, setCancelReason] = useState('');

  const clinicId = clinicService.getActiveClinicId();

  const loadData = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    try {
      const [aptsData, docsData, svcsData] = await Promise.all([
        clinicService.getAppointments(clinicId),
        clinicService.getDoctors(clinicId),
        clinicService.getServices(clinicId),
      ]);
      setAppointments(aptsData);
      setDoctors(docsData);
      setServices(svcsData);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: getErrorMessage(err, 'فشل تحميل المواعيد'),
      });
    } finally {
      setLoading(false);
    }
  }, [clinicId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const list = appointments.filter(apt => {
      if (filter !== 'all' && apt.status !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!apt.patient_name.toLowerCase().includes(q) &&
            !apt.reference_number.toLowerCase().includes(q) &&
            !apt.patient_phone.includes(q)) return false;
      }
      if (dateFilter) {
        const aptDate = apt.datetime.split('T')[0];
        if (aptDate !== dateFilter) return false;
      }
      if (doctorFilter !== 'all' && apt.doctor_id !== doctorFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.datetime).getTime() - new Date(a.datetime).getTime();
      if (sortBy === 'date-asc') return new Date(a.datetime).getTime() - new Date(b.datetime).getTime();
      return a.patient_name.localeCompare(b.patient_name, 'ar');
    });

    return list;
  }, [appointments, filter, search, dateFilter, doctorFilter, sortBy]);

  const stats = useMemo(() => ({
    total: appointments.length,
    pending: appointments.filter(a => a.status === 'pending').length,
    confirmed: appointments.filter(a => a.status === 'confirmed').length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
    noShow: appointments.filter(a => a.status === 'no_show').length,
  }), [appointments]);

  const updateStatus = async (apt: DbAppointment, newStatus: AppointmentStatus) => {
    try {
      await clinicService.updateAppointment(apt.id, { status: newStatus });
      setAppointments(prev => prev.map(a => a.id === apt.id ? { ...a, status: newStatus } : a));
      toast({ title: 'تم تحديث الحالة', description: `${apt.patient_name} — ${statusConfig[newStatus].label}` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
    setShowActions(null);
  };

  const handleCancel = async () => {
    if (!selectedApt) return;
    try {
      await clinicService.updateAppointment(selectedApt.id, { status: 'cancelled', notes: cancelReason || selectedApt.notes });
      setAppointments(prev => prev.map(a => a.id === selectedApt.id ? { ...a, status: 'cancelled' } : a));
      toast({ title: 'تم إلغاء الموعد', description: `تم إلغاء موعد ${selectedApt.patient_name}` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
    setShowCancelConfirm(false);
    setCancelReason('');
    setSelectedApt(null);
  };

  const handleReschedule = async () => {
    if (!selectedApt || !newDate || !newTime) {
      toast({ title: 'خطأ', description: 'أدخل التاريخ والوقت الجديد', variant: 'destructive' });
      return;
    }
    const newDatetime = `${newDate}T${newTime}:00`;
    try {
      await clinicService.updateAppointment(selectedApt.id, { datetime: newDatetime, status: 'rescheduled' });
      setAppointments(prev => prev.map(a => a.id === selectedApt.id ? { ...a, datetime: newDatetime, status: 'rescheduled' } : a));
      toast({ title: 'تم التأجيل', description: `تم تأجيل موعد ${selectedApt.patient_name}` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
    setShowReschedule(false);
    setSelectedApt(null);
  };

  const handleAddManual = async () => {
    if (!manualName.trim() || !manualPhone.trim() || !manualDate || !manualTime) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الاسم والهاتف والتاريخ والوقت مطلوبة' });
      return;
    }
    if (!clinicId) return;

    setSaving(true);
    try {
      const refNumber = `CL-${Date.now().toString(36).toUpperCase()}`;
      const newApt = await clinicService.addAppointment({
        clinic_id: clinicId,
        patient_name: manualName.trim(),
        patient_phone: manualPhone.trim(),
        patient_email: null,
        service_id: manualService || null,
        doctor_id: manualDoctor || null,
        datetime: `${manualDate}T${manualTime}:00`,
        status: manualStatus,
        qr_token: `qr-${Date.now()}`,
        reference_number: refNumber,
        notes: manualNotes.trim() || null,
      });

      setAppointments(prev => [newApt, ...prev]);
      toast({ title: 'تم إضافة الموعد', description: `${manualName} — ${refNumber}` });

      setManualName('');
      setManualPhone('');
      setManualDoctor('');
      setManualService('');
      setManualDate('');
      setManualTime('');
      setManualNotes('');
      setManualStatus('confirmed');
      setShowAddManual(false);
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const sendToQueue = async (apt: DbAppointment) => {
    const doctor = doctors.find(d => d.id === apt.doctor_id);
    try {
      const activeQueue = await clinicService.getLiveQueue(clinicId || 'clinic-001', true);
      const existing = activeQueue.find(q => q.patient_name === apt.patient_name);

      if (existing) {
        toast({ title: 'موجود بالفعل', description: `${apt.patient_name} موجود في الطابور`, variant: 'destructive' });
        setShowActions(null);
        return;
      }

      const created = await clinicService.addQueueEntry({
        clinic_id: clinicId || 'clinic-001',
        appointment_id: apt.id,
        doctor_id: apt.doctor_id || undefined,
        patient_name: apt.patient_name,
        reference_number: apt.reference_number,
        doctor_name: doctor?.name || 'غير محدد',
        room_number: doctor?.room_number || '1',
        status: 'waiting',
        notes: 'من المواعيد',
      });

      toast({ title: 'تم الإرسال للطابور', description: `${apt.patient_name} — تسلسل #${created.daily_sequence}` });
    } catch (err) {
      console.error('Queue send error:', err);
      toast({ title: 'خطأ', description: 'خطأ في الاتصال', variant: 'destructive' });
    }
    setShowActions(null);
  };

  const exportToExcel = () => {
    const BOM = '\uFEFF';
    const headers = ['رقم المرجع', 'اسم المريض', 'رقم الجوال', 'الخدمة', 'الطبيب', 'التاريخ', 'الوقت', 'الحالة'];
    const rows = filtered.map(apt => {
      const doctor = doctors.find(d => d.id === apt.doctor_id);
      const service = services.find(s => s.id === apt.service_id);
      return [
        apt.reference_number,
        apt.patient_name,
        apt.patient_phone,
        service?.name || '-',
        doctor?.name || '-',
        formatDate(apt.datetime),
        formatTime(apt.datetime),
        statusConfig[apt.status as AppointmentStatus]?.label || apt.status,
      ];
    });

    const csvContent = BOM + [headers, ...rows].map(row =>
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `مواعيد_العيادة_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast({ title: 'تم التصدير', description: `تم تصدير ${filtered.length} موعد بنجاح` });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل المواعيد...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">إدارة المواعيد</h1>
          <p className="text-sm text-muted-foreground">متابعة وإدارة جميع الحجوزات الحقيقية</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowAddManual(true)} className="gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
            <CalendarPlus className="size-4" />إضافة موعد يدوي
          </Button>
          <Button onClick={exportToExcel} variant="outline" className="gap-2 text-green-700 border-green-300 hover:bg-green-50 dark:text-green-300 dark:border-green-700 dark:hover:bg-green-900/20">
            <FileSpreadsheet className="size-4" />تصدير Excel
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MiniStat label="الكل" value={stats.total} color="bg-gray-500" />
        <MiniStat label="قيد الانتظار" value={stats.pending} color="bg-yellow-500" />
        <MiniStat label="مؤكد" value={stats.confirmed} color="bg-blue-500" />
        <MiniStat label="مكتمل" value={stats.completed} color="bg-emerald-500" />
        <MiniStat label="ملغي" value={stats.cancelled} color="bg-red-500" />
        <MiniStat label="لم يحضر" value={stats.noShow} color="bg-orange-500" />
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border bg-card space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Filter className="size-4" /><span>تصفية وبحث</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو المرجع..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="text-sm" />
          <select value={doctorFilter} onChange={e => setDoctorFilter(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="all">جميع الأطباء</option>
            {doctors.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="date-desc">الأحدث أولًا</option>
            <option value="date-asc">الأقدم أولًا</option>
            <option value="name">أبجدي</option>
          </select>
          {(search || dateFilter || doctorFilter !== 'all' || filter !== 'all') && (
            <Button variant="outline" size="sm" className="gap-1.5 h-10" onClick={() => { setSearch(''); setDateFilter(''); setDoctorFilter('all'); setFilter('all'); }}>
              <X className="size-3.5" />مسح
            </Button>
          )}
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `الكل (${appointments.length})` },
          { id: 'pending', label: `قيد الانتظار (${stats.pending})` },
          { id: 'confirmed', label: `مؤكد (${stats.confirmed})` },
          { id: 'completed', label: `مكتمل (${stats.completed})` },
          { id: 'cancelled', label: `ملغي (${stats.cancelled})` },
        ].map(f => (
          <Button key={f.id} variant={filter === f.id ? 'default' : 'outline'} size="sm" className="text-xs" onClick={() => setFilter(f.id)}>
            {f.label}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-right p-3 font-medium text-muted-foreground w-10">#</th>
                <th className="text-right p-3 font-medium text-muted-foreground">المريض</th>
                <th className="text-right p-3 font-medium text-muted-foreground">الخدمة</th>
                <th className="text-right p-3 font-medium text-muted-foreground">الطبيب</th>
                <th className="text-right p-3 font-medium text-muted-foreground">الموعد</th>
                <th className="text-right p-3 font-medium text-muted-foreground">الحالة</th>
                <th className="text-right p-3 font-medium text-muted-foreground">المرجع</th>
                <th className="text-center p-3 font-medium text-muted-foreground">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((apt, idx) => {
                const doctor = doctors.find(d => d.id === apt.doctor_id);
                const service = services.find(s => s.id === apt.service_id);
                const status = statusConfig[apt.status as AppointmentStatus] || statusConfig.pending;
                const StatusIcon = status.icon;
                const availableTransitions = STATUS_FLOW[apt.status as AppointmentStatus] || [];

                return (
                  <tr key={apt.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-3 text-muted-foreground text-xs tabular-nums">{idx + 1}</td>
                    <td className="p-3">
                      <p className="font-medium text-sm">{apt.patient_name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums mt-0.5 flex items-center gap-1" dir="ltr">
                        <Phone className="size-3" />{apt.patient_phone}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="text-sm">{service?.name || '-'}</p>
                      <p className="text-xs text-muted-foreground">{service?.price_range}</p>
                    </td>
                    <td className="p-3">
                      <p className="text-sm">{doctor?.name || '-'}</p>
                      <p className="text-xs text-muted-foreground">{doctor?.specialty}</p>
                    </td>
                    <td className="p-3">
                      <p className="text-sm tabular-nums">{formatDate(apt.datetime)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums flex items-center gap-1">
                        <Clock className="size-3" />{formatTime(apt.datetime)}
                      </p>
                    </td>
                    <td className="p-3">
                      <Badge className={`${status.color} text-[11px] gap-1`} variant="secondary">
                        <StatusIcon className="size-3" />{status.label}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded tabular-nums">{apt.reference_number}</code>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center relative">
                        {availableTransitions.length > 0 && (
                          <div className="relative">
                            <Button variant="ghost" size="sm" className="size-8 p-0" onClick={() => setShowActions(showActions === apt.id ? null : apt.id)}>
                              <MoreHorizontal className="size-4" />
                            </Button>
                            {showActions === apt.id && (
                              <div className="absolute left-0 top-full mt-1 z-50 w-52 rounded-xl border bg-popover p-2 shadow-xl animate-in fade-in slide-in-from-top-1">
                                <p className="text-[10px] text-muted-foreground font-medium px-2 py-1">تغيير الحالة</p>
                                {availableTransitions.map(newStatus => {
                                  const cfg = statusConfig[newStatus];
                                  const Icon = cfg.icon;
                                  return (
                                    <button key={newStatus} onClick={() => updateStatus(apt, newStatus)} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-muted transition-colors text-right">
                                      <Icon className="size-3.5" />{cfg.label}
                                    </button>
                                  );
                                })}
                                <hr className="my-1.5" />
                                {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                                  <button onClick={() => { setSelectedApt(apt); setNewDate(apt.datetime.split('T')[0]); setNewTime(apt.datetime.split('T')[1]?.slice(0, 5) || '09:00'); setShowReschedule(true); setShowActions(null); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-muted text-indigo-600 text-right">
                                    <CalendarClock className="size-3.5" />تأجيل
                                  </button>
                                )}
                                {(apt.status === 'confirmed' || apt.status === 'checked_in') && (
                                  <button onClick={() => sendToQueue(apt)} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-muted text-primary text-right">
                                    <Megaphone className="size-3.5" />إرسال للطابور
                                  </button>
                                )}
                                {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                                  <button onClick={() => { setSelectedApt(apt); setCancelReason(''); setShowCancelConfirm(true); setShowActions(null); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-muted text-red-600 text-right">
                                    <Ban className="size-3.5" />إلغاء
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        {availableTransitions.length === 0 && (
                          <Button variant="ghost" size="sm" className="size-8 p-0"><Eye className="size-4" /></Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="p-12 text-center text-muted-foreground">
            <CalendarDays className="size-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">لا توجد مواعيد{appointments.length === 0 ? ' بعد' : ' مطابقة'}</p>
            <p className="text-xs mt-1">{appointments.length === 0 ? 'أضف أول موعد يدوي أو انتظر حجوزات المرضى' : 'جرّب تغيير الفلتر'}</p>
          </div>
        )}
      </div>

      {showActions && <div className="fixed inset-0 z-40" onClick={() => setShowActions(null)} />}

      {/* Add Manual Modal */}
      {showAddManual && (
        <Modal onClose={() => setShowAddManual(false)}>
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#1565C0] flex items-center justify-center">
                <CalendarPlus className="size-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold">إضافة موعد يدوي</h3>
                <p className="text-xs text-muted-foreground">أنشئ موعدًا جديدًا يدويًا</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label className="text-xs">اسم المريض *</Label><Input value={manualName} onChange={e => setManualName(e.target.value)} placeholder="الاسم الكامل" /></div>
              <div className="space-y-2"><Label className="text-xs">رقم الهاتف *</Label><Input value={manualPhone} onChange={e => setManualPhone(e.target.value)} placeholder="07XX XXX XXXX" dir="ltr" className="text-left" /></div>
              <div className="space-y-2">
                <Label className="text-xs">الطبيب</Label>
                <select value={manualDoctor} onChange={e => setManualDoctor(e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">اختر الطبيب</option>
                  {doctors.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">الخدمة</Label>
                <select value={manualService} onChange={e => setManualService(e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">اختر الخدمة</option>
                  {services.map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div className="space-y-2"><Label className="text-xs">التاريخ *</Label><Input type="date" value={manualDate} onChange={e => setManualDate(e.target.value)} /></div>
              <div className="space-y-2"><Label className="text-xs">الوقت *</Label><Input type="time" value={manualTime} onChange={e => setManualTime(e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label className="text-xs">ملاحظات</Label><Input value={manualNotes} onChange={e => setManualNotes(e.target.value)} placeholder="ملاحظات إضافية..." /></div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1 gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]" onClick={handleAddManual} disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}إضافة الموعد
              </Button>
              <Button variant="outline" onClick={() => setShowAddManual(false)}>إلغاء</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reschedule Modal */}
      {showReschedule && selectedApt && (
        <Modal onClose={() => { setShowReschedule(false); setSelectedApt(null); }}>
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <CalendarClock className="size-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-bold">تأجيل الموعد</h3>
                <p className="text-xs text-muted-foreground">{selectedApt.patient_name}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>التاريخ الجديد *</Label><Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} /></div>
              <div className="space-y-2"><Label>الوقت الجديد *</Label><Input type="time" value={newTime} onChange={e => setNewTime(e.target.value)} /></div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1 gap-1.5 bg-indigo-600 hover:bg-indigo-700" onClick={handleReschedule}>
                <CalendarClock className="size-4" />تأكيد التأجيل
              </Button>
              <Button variant="outline" onClick={() => { setShowReschedule(false); setSelectedApt(null); }}>إلغاء</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Cancel Modal */}
      {showCancelConfirm && selectedApt && (
        <Modal onClose={() => { setShowCancelConfirm(false); setSelectedApt(null); }}>
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <Ban className="size-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold">إلغاء الموعد</h3>
                <p className="text-xs text-muted-foreground">{selectedApt.patient_name} — {selectedApt.reference_number}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>سبب الإلغاء (اختياري)</Label>
              <Input placeholder="مثل: طلب المريض..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} />
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1 gap-1.5 bg-red-600 hover:bg-red-700" onClick={handleCancel}>
                <Ban className="size-4" />تأكيد الإلغاء
              </Button>
              <Button variant="outline" onClick={() => { setShowCancelConfirm(false); setSelectedApt(null); }}>تراجع</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="p-3 rounded-xl border bg-card text-center">
      <div className={`size-2.5 rounded-full ${color} mx-auto mb-2`} />
      <p className="text-xl font-bold tabular-nums">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl bg-card border p-6 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 left-4 size-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80">
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  );
}
