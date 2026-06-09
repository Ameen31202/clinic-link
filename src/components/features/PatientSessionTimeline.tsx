import { useState, useEffect } from 'react';
import {
  Clock, CheckCircle2, XCircle, CalendarDays, X,
  Stethoscope, CreditCard, Loader2, User, Phone, Cake,
  ClipboardList, TrendingUp
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbSession } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

interface PatientSessionTimelineProps {
  clinicId: string;
  patientId: string;
  onClose: () => void;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  scheduled: { label: 'مجدولة', color: 'bg-blue-100 text-blue-700', icon: CalendarDays },
  in_progress: { label: 'قيد التنفيذ', color: 'bg-purple-100 text-purple-700', icon: Stethoscope },
  completed: { label: 'مكتملة', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  cancelled: { label: 'ملغاة', color: 'bg-red-100 text-red-700', icon: XCircle },
  no_show: { label: 'لم يحضر', color: 'bg-orange-100 text-orange-700', icon: XCircle },
  postponed: { label: 'مؤجلة', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
};

function formatDate(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function PatientSessionTimeline({ clinicId, patientId, onClose }: PatientSessionTimelineProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    patient: { full_name: string; phone: string | null; birth_date: string | null } | null;
    stats: {
      total_sessions: number;
      completed: number;
      scheduled: number;
      cancelled: number;
      total_cost: number;
      total_paid: number;
      total_remaining: number;
    };
    timeline: DbSession[];
  } | null>(null);

  useEffect(() => {
    clinicService.getPatientSessionTimeline(clinicId, patientId)
      .then(setData)
      .catch(err => toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' }))
      .finally(() => setLoading(false));
  }, [clinicId, patientId, toast]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
        <div className="bg-card border rounded-2xl p-12">
          <Loader2 className="size-8 animate-spin text-primary mx-auto" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { patient, stats, timeline } = data;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-card border-b p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ClipboardList className="size-5 text-primary" />
            سجل جلسات المريض
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="size-5" /></Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Patient Info */}
          {patient && (
            <div className="bg-primary/5 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="size-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{patient.full_name}</h3>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                    {patient.phone && <span className="flex items-center gap-1"><Phone className="size-3" /> {patient.phone}</span>}
                    {patient.birth_date && <span className="flex items-center gap-1"><Cake className="size-3" /> {patient.birth_date}</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border rounded-lg p-3 text-center">
              <p className="text-2xl font-bold">{stats.total_sessions}</p>
              <p className="text-xs text-muted-foreground">إجمالي الجلسات</p>
            </div>
            <div className="bg-card border rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-emerald-600">{stats.completed}</p>
              <p className="text-xs text-muted-foreground">مكتملة</p>
            </div>
            <div className="bg-card border rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.scheduled}</p>
              <p className="text-xs text-muted-foreground">مجدولة</p>
            </div>
            <div className="bg-card border rounded-lg p-3 text-center">
              <p className="text-2xl font-bold">{stats.total_cost.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">إجمالي التكلفة</p>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><CreditCard className="size-3" /> المدفوع</p>
              <p className="font-bold text-emerald-700 dark:text-emerald-300 mt-1">{stats.total_paid.toLocaleString()} د.ع</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="size-3" /> المتبقي</p>
              <p className="font-bold text-red-700 dark:text-red-300 mt-1">{stats.total_remaining.toLocaleString()} د.ع</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><CalendarDays className="size-3" /> الجلسات المطلوبة</p>
              <p className="font-bold text-blue-700 dark:text-blue-300 mt-1">
                {timeline.reduce((sum, s) => sum + (s.sessions_required || 0), 0)}
              </p>
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">خط الزمن</h3>
            {timeline.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">لا توجد جلسات مسجلة</p>
            ) : (
              <div className="relative space-y-4">
                <div className="absolute right-4 top-0 bottom-0 w-0.5 bg-border" />
                {timeline.map((session, index) => {
                  const st = statusConfig[session.status] || statusConfig.scheduled;
                  const StIcon = st.icon;
                  const isLast = index === timeline.length - 1;
                  return (
                    <div key={session.id} className="relative flex gap-4 pr-8">
                      <div className={`absolute right-2 top-3 size-5 rounded-full border-2 flex items-center justify-center z-10 ${
                        session.status === 'completed' ? 'bg-emerald-500 border-emerald-500' : 'bg-card border-border'
                      }`}>
                        {session.status === 'completed' && <CheckCircle2 className="size-3 text-white" />}
                      </div>
                      <div className={`flex-1 border rounded-xl p-4 ${isLast ? 'border-primary/30 bg-primary/5' : 'bg-card'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={`${st.color} gap-1 text-xs`}>
                              <StIcon className="size-3" />
                              {st.label}
                            </Badge>
                            <span className="text-sm font-bold">جلسة #{session.session_number}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{session.session_date ? formatDate(session.session_date) : ''}</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-xs text-muted-foreground">النوع</p>
                            <p className="font-medium">{session.session_type}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">الطبيب</p>
                            <p className="font-medium">{session.doctor_name || '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">التكلفة</p>
                            <p className="font-medium">{session.cost?.toLocaleString() || '0'} د.ع</p>
                          </div>
                        </div>
                        {session.diagnosis && (
                          <div className="mt-2 text-sm">
                            <p className="text-xs text-muted-foreground">التشخيص</p>
                            <p className="text-muted-foreground">{session.diagnosis}</p>
                          </div>
                        )}
                        {session.procedures_performed && (
                          <div className="mt-1 text-sm">
                            <p className="text-xs text-muted-foreground">الإجراء</p>
                            <p className="text-muted-foreground">{session.procedures_performed}</p>
                          </div>
                        )}
                        {session.next_visit_date && (
                          <div className="mt-2 flex items-center gap-1 text-xs text-blue-600">
                            <CalendarDays className="size-3" />
                            الجلسة القادمة: {formatDate(session.next_visit_date)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
