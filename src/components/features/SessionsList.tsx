import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ClipboardList, Search, CalendarDays, Clock,
  XCircle, CheckCircle2, AlertCircle, MoreHorizontal, Plus,
  CreditCard, MessageCircle, Copy, Stethoscope,
  Loader2, Eye, Trash2, Edit3
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbSession, type DbDoctor } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';
import SessionForm from './SessionForm';
import SessionDetail from './SessionDetail';

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  scheduled: { label: 'مجدولة', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: CalendarDays },
  in_progress: { label: 'قيد التنفيذ', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: Stethoscope },
  completed: { label: 'مكتملة', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300', icon: CheckCircle2 },
  cancelled: { label: 'ملغاة', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  no_show: { label: 'لم يحضر', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: AlertCircle },
  postponed: { label: 'مؤجلة', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
};

function formatDate(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

export default function SessionsList() {
  const { toast } = useToast();
  const [sessions, setSessions] = useState<DbSession[]>([]);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [showActions, setShowActions] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedSession, setSelectedSession] = useState<DbSession | null>(null);

  const clinicId = clinicService.getActiveClinicId();

  const loadData = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    try {
      const [sessionsData, docsData] = await Promise.all([
        clinicService.getAllClinicSessions(clinicId),
        clinicService.getDoctors(clinicId),
      ]);
      setSessions(sessionsData);
      setDoctors(docsData);
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [clinicId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    let rows = [...sessions];
    if (filter !== 'all') rows = rows.filter(s => s.status === filter);
    if (search.trim()) rows = rows.filter(s => (s.patient_name || '').toLowerCase().includes(search.toLowerCase()));
    if (dateFilter) rows = rows.filter(s => s.session_date?.startsWith(dateFilter));
    if (doctorFilter !== 'all') rows = rows.filter(s => s.doctor_id === doctorFilter);
    return rows;
  }, [sessions, filter, search, dateFilter, doctorFilter]);

  const handleDelete = async (sessionId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الجلسة؟')) return;
    try {
      await clinicService.deleteSession(sessionId);
      toast({ title: 'تم الحذف', description: 'تم حذف الجلسة بنجاح' });
      loadData();
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  const handleCopyNotes = async (sessionId: string) => {
    try {
      await clinicService.copyPreviousSessionNotes(sessionId);
      toast({ title: 'تم النسخ', description: 'تم نسخ ملاحظات الجلسة السابقة' });
      loadData();
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  const handleConvertToInvoice = async (sessionId: string) => {
    try {
      const result = await clinicService.convertSessionToInvoice(sessionId);
      toast({ title: 'تم التحويل', description: `تم إنشاء الفاتورة رقم ${result.invoice_number}` });
      loadData();
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  const handleSendReminder = async (sessionId: string) => {
    try {
      await clinicService.sendSessionWhatsAppReminder(sessionId);
      toast({ title: 'تم الإرسال', description: 'تم إرسال تذكير الواتساب بنجاح' });
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  const stats = useMemo(() => {
    const total = sessions.length;
    const completed = sessions.filter(s => s.status === 'completed').length;
    const scheduled = sessions.filter(s => s.status === 'scheduled').length;
    const totalRevenue = sessions.reduce((sum, s) => sum + (s.cost || 0), 0);
    return { total, completed, scheduled, totalRevenue };
  }, [sessions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <ClipboardList className="size-6 text-primary" />
            سجل الجلسات
          </h1>
          <p className="text-sm text-muted-foreground mt-1">إدارة جلسات المرضى والعلاجات</p>
        </div>
        <Button onClick={() => { setSelectedSession(null); setShowAdd(true); }} className="gap-2">
          <Plus className="size-4" />
          جلسة جديدة
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">إجمالي الجلسات</p>
          <p className="text-2xl font-bold mt-1">{stats.total}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">مكتملة</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600">{stats.completed}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">مجدولة</p>
          <p className="text-2xl font-bold mt-1 text-blue-600">{stats.scheduled}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">إجمالي الإيرادات</p>
          <p className="text-2xl font-bold mt-1">{stats.totalRevenue.toLocaleString()} د.ع</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="بحث باسم المريض..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pr-10"
          />
        </div>
        <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="w-auto" />
        <select
          value={doctorFilter}
          onChange={e => setDoctorFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">جميع الأطباء</option>
          {doctors.map(d => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">جميع الحالات</option>
          <option value="scheduled">مجدولة</option>
          <option value="in_progress">قيد التنفيذ</option>
          <option value="completed">مكتملة</option>
          <option value="cancelled">ملغاة</option>
          <option value="no_show">لم يحضر</option>
          <option value="postponed">مؤجلة</option>
        </select>
      </div>

      {/* Sessions Table */}
      <div className="bg-card border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="size-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            <ClipboardList className="size-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد جلسات مطابقة للبحث</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-right font-semibold">#</th>
                  <th className="px-4 py-3 text-right font-semibold">المريض</th>
                  <th className="px-4 py-3 text-right font-semibold">التاريخ</th>
                  <th className="px-4 py-3 text-right font-semibold">النوع</th>
                  <th className="px-4 py-3 text-right font-semibold">الطبيب</th>
                  <th className="px-4 py-3 text-right font-semibold">التشخيص</th>
                  <th className="px-4 py-3 text-right font-semibold">التكلفة</th>
                  <th className="px-4 py-3 text-right font-semibold">الحالة</th>
                  <th className="px-4 py-3 text-right font-semibold"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map(session => {
                  const st = statusConfig[session.status] || statusConfig.scheduled;
                  const StIcon = st.icon;
                  return (
                    <tr key={session.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{session.session_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{session.patient_name || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {session.session_date ? formatDate(session.session_date) : '—'}
                        <div className="text-xs">{session.session_date ? formatTime(session.session_date) : ''}</div>
                      </td>
                      <td className="px-4 py-3">{session.session_type}</td>
                      <td className="px-4 py-3">{session.doctor_name || '—'}</td>
                      <td className="px-4 py-3 max-w-[200px] truncate">{session.diagnosis || '—'}</td>
                      <td className="px-4 py-3">
                        {session.cost ? (
                          <div>
                            <span className="font-medium">{session.cost.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground"> د.ع</span>
                            {session.amount_remaining && session.amount_remaining > 0 && (
                              <div className="text-xs text-red-500">متبقي: {session.amount_remaining.toLocaleString()}</div>
                            )}
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`${st.color} gap-1`}>
                          <StIcon className="size-3" />
                          {st.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => { setSelectedSession(session); setShowDetail(true); }}>
                            <Eye className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => { setSelectedSession(session); setShowEdit(true); }}>
                            <Edit3 className="size-4" />
                          </Button>
                          <div className="relative">
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => setShowActions(showActions === session.id ? null : session.id)}>
                              <MoreHorizontal className="size-4" />
                            </Button>
                            {showActions === session.id && (
                              <div className="absolute left-0 top-full z-50 bg-card border rounded-lg shadow-lg p-1 min-w-[180px] mt-1">
                                <button className="w-full text-right px-3 py-2 text-sm hover:bg-muted rounded-md flex items-center gap-2" onClick={() => { handleCopyNotes(session.id); setShowActions(null); }}>
                                  <Copy className="size-4" /> نسخ ملاحظات سابقة
                                </button>
                                <button className="w-full text-right px-3 py-2 text-sm hover:bg-muted rounded-md flex items-center gap-2" onClick={() => { handleConvertToInvoice(session.id); setShowActions(null); }}>
                                  <CreditCard className="size-4" /> تحويل إلى فاتورة
                                </button>
                                {session.next_visit_date && (
                                  <button className="w-full text-right px-3 py-2 text-sm hover:bg-muted rounded-md flex items-center gap-2" onClick={() => { handleSendReminder(session.id); setShowActions(null); }}>
                                    <MessageCircle className="size-4" /> تذكير واتساب
                                  </button>
                                )}
                                <button className="w-full text-right px-3 py-2 text-sm hover:bg-muted rounded-md text-red-500 flex items-center gap-2" onClick={() => { handleDelete(session.id); setShowActions(null); }}>
                                  <Trash2 className="size-4" /> حذف
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(showAdd || showEdit) && (
        <SessionForm
          session={showEdit ? selectedSession : null}
          doctors={doctors}
          onClose={() => { setShowAdd(false); setShowEdit(false); }}
          onSave={() => { setShowAdd(false); setShowEdit(false); loadData(); }}
        />
      )}

      {/* Detail Modal */}
      {showDetail && selectedSession && (
        <SessionDetail
          session={selectedSession}
          onClose={() => setShowDetail(false)}
          onEdit={() => { setShowDetail(false); setShowEdit(true); }}
        />
      )}
    </div>
  );
}
