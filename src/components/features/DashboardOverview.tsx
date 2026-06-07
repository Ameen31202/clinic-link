import { useEffect, useState } from 'react';
import {
  CalendarDays, Users, TrendingUp, Clock, Star,
  UserCheck, AlertCircle, CheckCircle2, XCircle, Gift, Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { clinicService, type Clinic, type DbAppointment, type DbDoctor } from '@/lib/clinicService';

const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
  confirmed: { label: 'مؤكد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: CheckCircle2 },
  checked_in: { label: 'وصل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: UserCheck },
  in_consultation: { label: 'في الكشف', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: Users },
  completed: { label: 'مكتمل', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: CheckCircle2 },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  no_show: { label: 'لم يحضر', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: AlertCircle },
};

export default function DashboardOverview() {
  const [stats, setStats] = useState({ todayAppointments: 0, completedToday: 0, pendingToday: 0, cancelledToday: 0, noShowToday: 0, totalPatients: 0, monthlyRevenue: 0, avgRating: 0, queueLength: 0, avgWaitTime: '—' });
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [appointments, setAppointments] = useState<DbAppointment[]>([]);
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [subscription, setSubscription] = useState<{ plan: string; expiresAt: string } | null>(null);

  useEffect(() => {
    const clinicId = clinicService.getActiveClinicId();
    if (!clinicId) return;
    clinicService.getDashboard(clinicId)
      .then(data => {
        setStats(prev => ({ ...prev, ...data.stats }));
        setClinic(data.clinic || null);
        setAppointments(data.appointments || []);
        setDoctors(data.doctors || []);
        setSubscription(data.subscription || null);
      })
      .catch(error => console.error('Failed to load dashboard from MySQL:', error));
  }, []);

  // Subscription status from MySQL
  const daysRemaining = subscription
    ? Math.max(0, Math.ceil((new Date(subscription.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 14;

  return (
    <div className="space-y-6">
      {/* Trial Banner */}
      {subscription && subscription.plan === 'trial' && (
        <div className={`p-4 rounded-xl border-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
          daysRemaining > 7
            ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10'
            : daysRemaining > 3
            ? 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/10'
            : 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`size-10 rounded-xl flex items-center justify-center ${
              daysRemaining > 7 ? 'bg-green-100 dark:bg-green-900/30' :
              daysRemaining > 3 ? 'bg-yellow-100 dark:bg-yellow-900/30' :
              'bg-red-100 dark:bg-red-900/30'
            }`}>
              <Gift className={`size-5 ${
                daysRemaining > 7 ? 'text-green-600' : daysRemaining > 3 ? 'text-yellow-600' : 'text-red-600'
              }`} />
            </div>
            <div>
              <p className="font-semibold text-sm">
                الباقة التجريبية — {daysRemaining} يوم متبقي
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                استفد من كامل المميزات ورتّب عيادتك قبل انتهاء الفترة التجريبية
              </p>
            </div>
          </div>
          <Link to="/pricing">
            <Button size="sm" className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] shrink-0">
              <Zap className="size-3.5" />
              ترقية الباقة
            </Button>
          </Link>
        </div>
      )}
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">نظرة عامة</h1>
        <p className="text-sm text-muted-foreground">مرحبًا بك في لوحة تحكم {clinic?.name || 'عيادتك'}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'مواعيد اليوم', value: stats.todayAppointments, icon: CalendarDays, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
          { label: 'إجمالي المرضى', value: stats.totalPatients.toLocaleString(), icon: Users, color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30' },
          { label: 'إيرادات الشهر', value: `${Number(stats.monthlyRevenue || 0).toLocaleString('ar-IQ')} د.ع`, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-100 dark:bg-purple-900/30' },
          { label: 'متوسط التقييم', value: stats.avgRating, icon: Star, color: 'text-yellow-600', bg: 'bg-yellow-100 dark:bg-yellow-900/30' },
        ].map((stat, i) => (
          <div key={i} className="p-4 rounded-xl border bg-card">
            <div className="flex items-center justify-between mb-3">
              <div className={`size-9 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`size-4 ${stat.color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Queue */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border bg-card">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="font-semibold">مواعيد اليوم</h2>
              <Badge variant="secondary">{stats.queueLength} في الطابور</Badge>
            </div>
            <div className="divide-y">
              {!appointments.length && <div className="p-6 text-center text-sm text-muted-foreground">لا توجد مواعيد لهذا اليوم بعد.</div>}
              {appointments.slice(0, 6).map(apt => {
                const doctor = doctors.find(d => d.id === apt.doctor_id);
                const status = statusConfig[apt.status] || statusConfig.pending;
                return (
                  <div key={apt.id} className="p-4 flex items-center gap-4 hover:bg-muted/50 transition-colors">
                    <div className="size-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <status.icon className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{apt.patient_name}</p>
                        <Badge className={`${status.color} text-[10px] px-1.5 py-0`} variant="secondary">
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {doctor?.name} • {new Date(apt.datetime).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums shrink-0">{apt.reference_number}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Stats */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="font-semibold text-sm mb-3">حالة اليوم</h3>
            <div className="space-y-3">
              {[
                { label: 'مكتمل', value: stats.completedToday, total: stats.todayAppointments, color: 'bg-green-500' },
                { label: 'في الانتظار', value: stats.pendingToday, total: stats.todayAppointments, color: 'bg-yellow-500' },
                { label: 'ملغي', value: stats.cancelledToday, total: stats.todayAppointments, color: 'bg-red-500' },
                { label: 'لم يحضر', value: stats.noShowToday, total: stats.todayAppointments, color: 'bg-orange-500' },
              ].map((item, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium tabular-nums">{item.value}/{item.total}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.total ? (item.value / item.total) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Doctors */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="font-semibold text-sm mb-3">الأطباء النشطون</h3>
            <div className="space-y-3">
              {!doctors.filter(d => d.status === 'available').length && <p className="text-sm text-muted-foreground text-center py-4">لا يوجد أطباء متاحون حاليًا.</p>}
              {doctors.filter(d => d.status === 'available').slice(0, 4).map(doctor => (
                <div key={doctor.id} className="flex items-center gap-3">
                  <img src={doctor.avatar_url} alt={doctor.name} className="size-8 rounded-full object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doctor.name}</p>
                    <p className="text-xs text-muted-foreground">{doctor.specialty}</p>
                  </div>
                  <div className="size-2 rounded-full bg-green-500" />
                </div>
              ))}
            </div>
          </div>

          {/* Wait Time */}
          <div className="rounded-xl border bg-card p-4 text-center">
            <Clock className="size-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">{stats.avgWaitTime}</p>
            <p className="text-xs text-muted-foreground">متوسط وقت الانتظار</p>
          </div>
        </div>
      </div>
    </div>
  );
}
