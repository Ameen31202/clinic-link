import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import {
  TrendingUp, AlertTriangle, Clock, Crown, Building2, ChevronDown, ChevronUp,
  Bell, CalendarDays, XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiGet } from '@/lib/api';

// Monthly growth data (mock)
interface MonthlyGrowthRow {
  month: string;
  clinics: number;
  cumulative: number;
}

interface ChartSlice {
  name: string;
  value: number;
  color?: string;
}

const MONTHLY_GROWTH: MonthlyGrowthRow[] = [
  { month: 'يناير', clinics: 2, cumulative: 2 },
  { month: 'فبراير', clinics: 1, cumulative: 3 },
  { month: 'مارس', clinics: 3, cumulative: 6 },
  { month: 'أبريل', clinics: 2, cumulative: 8 },
  { month: 'مايو', clinics: 4, cumulative: 12 },
  { month: 'يونيو', clinics: 3, cumulative: 15 },
  { month: 'يوليو', clinics: 5, cumulative: 20 },
  { month: 'أغسطس', clinics: 4, cumulative: 24 },
  { month: 'سبتمبر', clinics: 6, cumulative: 30 },
  { month: 'أكتوبر', clinics: 3, cumulative: 33 },
  { month: 'نوفمبر', clinics: 5, cumulative: 38 },
  { month: 'ديسمبر', clinics: 4, cumulative: 42 },
];

// Subscription distribution
const SUBSCRIPTION_DATA: ChartSlice[] = [
  { name: 'نشطة', value: 5, color: '#4CAF50' },
  { name: 'مجمّدة', value: 1, color: '#2196F3' },
  { name: 'موقوفة', value: 1, color: '#F44336' },
  { name: 'بانتظار التفعيل', value: 1, color: '#FFC107' },
];

// Tier distribution
const TIER_DATA: ChartSlice[] = [
  { name: 'المبتدئة', value: 3, color: '#9E9E9E' },
  { name: 'الاحترافية', value: 3, color: '#2196F3' },
  { name: 'المؤسسية', value: 2, color: '#9C27B0' },
];

// Alerts for clinics
interface ClinicAlert {
  id: string;
  clinicName: string;
  type: 'expiring' | 'expired' | 'inactive' | 'frozen';
  message: string;
  daysLeft?: number;
  date: string;
  severity: 'high' | 'medium' | 'low';
}

const CLINIC_ALERTS: ClinicAlert[] = [
  {
    id: 'alert-1',
    clinicName: 'مركز البشرة الجميلة',
    type: 'frozen',
    message: 'مجمّدة منذ 35 يومًا — الاشتراك سينتهي خلال 10 أيام',
    daysLeft: 10,
    date: '2024-12-10',
    severity: 'high',
  },
  {
    id: 'alert-2',
    clinicName: 'مركز الأطفال السعداء',
    type: 'expired',
    message: 'موقوفة — لم تجدد الاشتراك منذ 50 يومًا',
    date: '2024-10-30',
    severity: 'high',
  },
  {
    id: 'alert-3',
    clinicName: 'عيادة النفس المطمئنة',
    type: 'inactive',
    message: 'بانتظار التفعيل — لم تكمل إعداد الحساب',
    date: '2024-12-18',
    severity: 'medium',
  },
  {
    id: 'alert-4',
    clinicName: 'عيادة الابتسامة',
    type: 'expiring',
    message: 'اشتراك المبتدئة ينتهي خلال 15 يومًا',
    daysLeft: 15,
    date: '2025-01-05',
    severity: 'medium',
  },
  {
    id: 'alert-5',
    clinicName: 'عيادات العيون الذكية',
    type: 'expiring',
    message: 'اشتراك الاحترافية ينتهي خلال 25 يومًا',
    daysLeft: 25,
    date: '2025-01-15',
    severity: 'low',
  },
];

const ALERT_STYLES = {
  high: { bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', icon: XCircle, iconColor: 'text-red-500' },
  medium: { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', icon: AlertTriangle, iconColor: 'text-amber-500' },
  low: { bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800', icon: Clock, iconColor: 'text-blue-500' },
};

export default function AdminAnalytics() {
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [chartView, setChartView] = useState<'monthly' | 'cumulative'>('monthly');
  const [monthlyGrowth, setMonthlyGrowth] = useState<MonthlyGrowthRow[]>(MONTHLY_GROWTH);
  const [subscriptionData, setSubscriptionData] = useState<ChartSlice[]>(SUBSCRIPTION_DATA);
  const [tierData, setTierData] = useState<ChartSlice[]>(TIER_DATA);
  const [clinicAlerts, setClinicAlerts] = useState<ClinicAlert[]>(CLINIC_ALERTS);

  useEffect(() => {
    apiGet<{ monthlyGrowth: MonthlyGrowthRow[]; subscriptionData: ChartSlice[]; tierData: ChartSlice[]; alerts: ClinicAlert[] }>('/admin/analytics')
      .then(data => {
        if (data.monthlyGrowth?.length) setMonthlyGrowth(data.monthlyGrowth);
        if (data.subscriptionData?.length) setSubscriptionData(data.subscriptionData);
        if (data.tierData?.length) setTierData(data.tierData);
        if (data.alerts) setClinicAlerts(data.alerts);
      })
      .catch(error => console.error('Failed to load admin analytics from MySQL:', error));
  }, []);

  const visibleAlerts = showAllAlerts ? clinicAlerts : clinicAlerts.slice(0, 3);
  const highAlerts = clinicAlerts.filter(a => a.severity === 'high').length;

  // Calculate stats
  const totalActive = subscriptionData.find(s => s.name === 'نشطة')?.value || 0;
  const totalClinics = subscriptionData.reduce((a, b) => a + b.value, 0);
  const activePercentage = totalClinics ? Math.round((totalActive / totalClinics) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
            <TrendingUp className="size-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold">إحصائيات المنصة</h2>
            <p className="text-[10px] text-muted-foreground">نظرة شاملة على أداء المنصة</p>
          </div>
        </div>
        {highAlerts > 0 && (
          <Badge variant="destructive" className="gap-1 text-[10px] animate-pulse">
            <Bell className="size-3" />
            {highAlerts} تنبيه عاجل
          </Badge>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Growth Chart */}
        <div className="lg:col-span-2 p-5 rounded-xl border bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Building2 className="size-3.5 text-primary" />
                نمو العيادات المسجلة
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">خلال آخر 12 شهرًا</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setChartView('monthly')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                  chartView === 'monthly' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                شهري
              </button>
              <button
                onClick={() => setChartView('cumulative')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                  chartView === 'cumulative' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                تراكمي
              </button>
            </div>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'monthly' ? (
                <BarChart data={monthlyGrowth} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, fontSize: 12, direction: 'rtl' }}
                    formatter={(value: number) => [`${value} عيادة`, 'تسجيلات جديدة']}
                  />
                  <Bar dataKey="clinics" fill="#1E88E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={monthlyGrowth} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, fontSize: 12, direction: 'rtl' }}
                    formatter={(value: number) => [`${value} عيادة`, 'إجمالي العيادات']}
                  />
                  <defs>
                    <linearGradient id="colorCumulative" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4CAF50" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="cumulative" stroke="#4CAF50" fill="url(#colorCumulative)" strokeWidth={2} />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Growth Summary */}
          <div className="flex items-center gap-4 mt-3 pt-3 border-t">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="size-3.5 text-green-500" />
              <span className="text-[11px] text-muted-foreground">متوسط شهري:</span>
              <span className="text-xs font-semibold">3.5 عيادة</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-primary" />
              <span className="text-[11px] text-muted-foreground">هذا الشهر:</span>
              <span className="text-xs font-semibold text-primary">4 عيادات جديدة</span>
            </div>
          </div>
        </div>

        {/* Subscription Distribution */}
        <div className="p-5 rounded-xl border bg-card">
          <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-1">
            <Crown className="size-3.5 text-purple-500" />
            توزيع الاشتراكات
          </h3>
          <p className="text-[10px] text-muted-foreground mb-3">نسبة الحالات والخطط</p>

          {/* Active Percentage Ring */}
          <div className="flex items-center justify-center mb-3">
            <div className="relative">
              <svg className="size-24" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
                <circle
                  cx="50" cy="50" r="40" fill="none" stroke="#4CAF50" strokeWidth="8"
                  strokeDasharray={`${activePercentage * 2.51} ${251 - activePercentage * 2.51}`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-green-600">{activePercentage}%</span>
                <span className="text-[9px] text-muted-foreground">نشطة</span>
              </div>
            </div>
          </div>

          {/* Status Pie */}
          <div className="h-[120px] -mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={subscriptionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={48}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {subscriptionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 8, fontSize: 11, direction: 'rtl' }}
                  formatter={(value: number, name: string) => [`${value} عيادة`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {subscriptionData.map(item => (
              <div key={item.name} className="flex items-center gap-1.5 text-[10px]">
                <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-muted-foreground">{item.name}</span>
                <span className="font-semibold mr-auto">{item.value}</span>
              </div>
            ))}
          </div>

          {/* Tier Breakdown */}
          <div className="mt-3 pt-3 border-t">
            <p className="text-[10px] font-medium text-muted-foreground mb-2">توزيع الخطط:</p>
            <div className="space-y-1.5">
              {tierData.map(tier => (
                <div key={tier.name} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground w-14">{tier.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${(tier.value / totalClinics) * 100}%`, backgroundColor: tier.color }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold w-4 text-left">{tier.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Alerts Section */}
      <div className="p-5 rounded-xl border bg-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <AlertTriangle className="size-3.5 text-amber-500" />
            تنبيهات العيادات
            <Badge variant="secondary" className="text-[9px] mr-1">
              {clinicAlerts.length}
            </Badge>
          </h3>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-red-500" /> عاجل ({clinicAlerts.filter(a => a.severity === 'high').length})</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-amber-500" /> تحذير ({clinicAlerts.filter(a => a.severity === 'medium').length})</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-blue-500" /> معلومة ({clinicAlerts.filter(a => a.severity === 'low').length})</span>
          </div>
        </div>

        <div className="space-y-2.5">
          {visibleAlerts.map(alert => {
            const style = ALERT_STYLES[alert.severity];
            const AlertIcon = style.icon;
            return (
              <div
                key={alert.id}
                className={`p-3.5 rounded-lg border ${style.bg} ${style.border} flex items-start gap-3 transition-all hover:shadow-sm`}
              >
                <AlertIcon className={`size-4 shrink-0 mt-0.5 ${style.iconColor}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold">{alert.clinicName}</span>
                    <Badge
                      variant="secondary"
                      className={`text-[9px] ${
                        alert.type === 'expired' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                        alert.type === 'frozen' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' :
                        alert.type === 'inactive' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                        'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'
                      }`}
                    >
                      {alert.type === 'expired' ? 'منتهية' :
                       alert.type === 'frozen' ? 'مجمّدة' :
                       alert.type === 'inactive' ? 'غير مفعّلة' : 'تنتهي قريبًا'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">{alert.message}</p>
                </div>
                {alert.daysLeft !== undefined && (
                  <div className={`text-center shrink-0 px-2 py-1 rounded-md ${
                    alert.daysLeft <= 10 ? 'bg-red-100 dark:bg-red-900/40' : 'bg-muted'
                  }`}>
                    <p className={`text-sm font-bold tabular-nums ${alert.daysLeft <= 10 ? 'text-red-600' : 'text-foreground'}`}>
                      {alert.daysLeft}
                    </p>
                    <p className="text-[8px] text-muted-foreground">يوم</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {clinicAlerts.length > 3 && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-3 gap-1.5 text-xs text-muted-foreground"
            onClick={() => setShowAllAlerts(!showAllAlerts)}
          >
            {showAllAlerts ? (
              <>
                <ChevronUp className="size-3" />
                عرض أقل
              </>
            ) : (
              <>
                <ChevronDown className="size-3" />
                عرض الكل ({clinicAlerts.length - 3} إضافية)
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
