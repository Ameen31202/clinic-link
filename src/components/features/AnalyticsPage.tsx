import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { CalendarDays, TrendingUp, Users, Star, Clock, Activity, Loader2, FileBarChart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  clinicService,
  type AnalyticsTrendRow,
  type ClinicAnalytics,
  type DoctorPerformanceRow,
  type ServiceDistributionRow,
} from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

const WEEK_DAYS: Record<number, string> = {
  1: 'الأحد', 2: 'الاثنين', 3: 'الثلاثاء', 4: 'الأربعاء', 5: 'الخميس', 6: 'الجمعة', 7: 'السبت',
};
const PIE_COLORS = ['#1E88E5', '#4CAF50', '#FF9800', '#E53935', '#9C27B0', '#00ACC1', '#8D6E63', '#607D8B'];

type TimeRange = 'weekly' | 'monthly';

function formatNumber(value: number) {
  return new Intl.NumberFormat('ar-IQ').format(value || 0);
}

function percent(value: number) {
  return `${Number(value || 0).toFixed(1).replace('.0', '')}%`;
}

function emptyWeek() {
  return [1, 2, 3, 4, 5, 6, 7].map(dow => ({ day: WEEK_DAYS[dow], حجوزات: 0, مكتمل: 0, ملغي: 0 }));
}

function normalizeWeekly(rows: AnalyticsTrendRow[] = []) {
  const base = emptyWeek();
  rows.forEach(row => {
    const idx = Math.max(0, Math.min(6, Number(row.dow || 1) - 1));
    base[idx] = {
      day: WEEK_DAYS[Number(row.dow || idx + 1)] || base[idx].day,
      حجوزات: Number(row.bookings || 0),
      مكتمل: Number(row.completed || 0),
      ملغي: Number(row.cancelled || 0),
    };
  });
  return base;
}

function normalizeMonthly(rows: AnalyticsTrendRow[] = []) {
  if (!rows.length) return [{ month: 'لا توجد بيانات', حجوزات: 0, مكتمل: 0, ملغي: 0 }];
  return rows.map(row => ({
    month: String(row.month_key || ''),
    حجوزات: Number(row.bookings || 0),
    مكتمل: Number(row.completed || 0),
    ملغي: Number(row.cancelled || 0),
  }));
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('weekly');
  const [analytics, setAnalytics] = useState<ClinicAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const clinicId = clinicService.getActiveClinicId() || 'clinic-001';

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await clinicService.getAnalytics(clinicId);
      setAnalytics(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'تعذر تحميل التحليلات من MySQL'));
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const trendData = useMemo(() => timeRange === 'weekly'
    ? normalizeWeekly(analytics?.weekly || [])
    : normalizeMonthly(analytics?.monthly || []), [analytics, timeRange]);

  const serviceDistribution = analytics?.serviceDistribution?.length ? analytics.serviceDistribution : [{ name: 'لا توجد بيانات', value: 0 }];
  const doctorPerformance = analytics?.doctorPerformance || [];
  const totalAppointments = Number(analytics?.kpis?.totalAppointments || 0);
  const hasData = totalAppointments > 0 || doctorPerformance.length > 0 || Number(analytics?.kpis?.reviewsCount || 0) > 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل التحليلات من MySQL...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center space-y-4">
        <FileBarChart className="size-10 mx-auto text-muted-foreground" />
        <h2 className="font-bold">تعذر تحميل التحليلات</h2>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button onClick={loadAnalytics}>إعادة المحاولة</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">التحليلات والتقارير</h1>
          <p className="text-sm text-muted-foreground">البيانات المعروضة هنا من قاعدة MySQL فقط، بدون بيانات تجريبية.</p>
        </div>
        <Badge variant="secondary" className="text-xs gap-1">
          <Activity className="size-3" /> آخر تحديث: الآن
        </Badge>
      </div>

      {!hasData && (
        <div className="rounded-xl border bg-blue-50 dark:bg-blue-950/20 p-4 text-sm text-blue-800 dark:text-blue-200">
          لا توجد حجوزات أو تقييمات كافية بعد. ستظهر الرسوم تلقائيًا بعد إضافة مواعيد وتقييمات حقيقية.
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KPICard icon={CalendarDays} label="إجمالي الحجوزات" value={formatNumber(totalAppointments)} color="bg-blue-500" />
        <KPICard icon={TrendingUp} label="معدل الإتمام" value={percent(analytics?.kpis?.completionRate || 0)} color="bg-green-500" />
        <KPICard icon={Users} label="المرضى" value={formatNumber(analytics?.kpis?.newPatients || 0)} color="bg-purple-500" />
        <KPICard icon={Star} label="تقييم عام" value={Number(analytics?.kpis?.avgRating || 0).toFixed(1)} color="bg-yellow-500" />
      </div>

      <div className="p-5 rounded-xl border bg-card">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold">اتجاه الحجوزات</h2>
            <p className="text-xs text-muted-foreground">حجوزات، مكتملة، وملغية حسب الفترة</p>
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-muted">
            <button onClick={() => setTimeRange('weekly')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${timeRange === 'weekly' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>أسبوعي</button>
            <button onClick={() => setTimeRange('monthly')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${timeRange === 'monthly' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>شهري</button>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey={timeRange === 'weekly' ? 'day' : 'month'} tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="حجوزات" stroke="#1E88E5" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="مكتمل" stroke="#4CAF50" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="ملغي" stroke="#E53935" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-5 rounded-xl border bg-card">
          <div className="mb-5">
            <h2 className="text-lg font-bold">أداء الأطباء</h2>
            <p className="text-xs text-muted-foreground">حسب الحجوزات خلال آخر 30 يوم</p>
          </div>
          {doctorPerformance.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={doctorPerformance} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                  <Bar dataKey="appointments" name="الحجوزات" fill="#1E88E5" radius={[0, 6, 6, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyBox message="لا يوجد أطباء أو حجوزات بعد" />}
        </div>

        <div className="p-5 rounded-xl border bg-card">
          <div className="mb-5">
            <h2 className="text-lg font-bold">توزيع الخدمات</h2>
            <p className="text-xs text-muted-foreground">من الحجوزات الفعلية</p>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={serviceDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => value ? `${name}` : ''} labelLine={false}>
                  {serviceDistribution.map((_: ServiceDistributionRow, index: number) => <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value: number) => [formatNumber(value), 'حجز']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="p-5 rounded-xl border bg-card">
        <div className="mb-5 flex items-center gap-2">
          <Clock className="size-5 text-primary" />
          <div>
            <h2 className="text-lg font-bold">جدول الأطباء التفصيلي</h2>
            <p className="text-xs text-muted-foreground">كل الأرقام من قاعدة البيانات</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-right text-xs font-medium text-muted-foreground p-3">الطبيب</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">الحجوزات</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">مكتملة</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">ملغية</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">التقييم</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {doctorPerformance.length ? doctorPerformance.map((doc: DoctorPerformanceRow) => (
                <tr key={doc.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="p-3"><div className="flex items-center gap-3"><img src={doc.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.name)}&background=1E88E5&color=fff&size=100`} alt={doc.name} className="size-9 rounded-lg object-cover" /><div><p className="font-medium text-sm">{doc.name}</p><p className="text-[11px] text-muted-foreground">{doc.specialty}</p></div></div></td>
                  <td className="text-center p-3 tabular-nums font-medium">{formatNumber(doc.appointments)}</td>
                  <td className="text-center p-3 tabular-nums">{formatNumber(doc.completed)}</td>
                  <td className="text-center p-3 tabular-nums">{formatNumber(doc.cancelled)}</td>
                  <td className="text-center p-3"><div className="flex items-center justify-center gap-1"><Star className="size-3 text-yellow-500 fill-yellow-500" /><span className="text-xs font-medium tabular-nums">{Number(doc.rating_avg || 0).toFixed(1)}</span></div></td>
                  <td className="text-center p-3"><Badge variant="secondary" className="text-[10px]">{doc.status === 'available' ? 'متاح' : doc.status === 'frozen' ? 'مجمّد' : doc.status}</Badge></td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">لا توجد بيانات أطباء بعد</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPICard({ icon: Icon, label, value, color }: { icon: typeof CalendarDays; label: string; value: string; color: string }) {
  return <div className="p-4 rounded-xl border bg-card hover:shadow-md transition-shadow"><div className="flex items-center justify-between mb-3"><div className={`size-9 rounded-lg ${color} flex items-center justify-center`}><Icon className="size-4 text-white" /></div></div><p className="text-xl sm:text-2xl font-bold tabular-nums">{value}</p><p className="text-xs text-muted-foreground mt-0.5">{label}</p></div>;
}

function EmptyBox({ message }: { message: string }) {
  return <div className="h-64 rounded-xl border border-dashed flex items-center justify-center text-sm text-muted-foreground">{message}</div>;
}
