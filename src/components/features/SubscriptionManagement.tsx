import { useCallback, useEffect, useState } from 'react';
import {
  Crown, Calendar, Clock, Play, Snowflake, XCircle, CheckCircle2,
  ArrowUpDown, Search, Plus, Minus, RotateCcw, Building2,
  CreditCard, AlertTriangle, CalendarPlus, Timer, Gift, Zap,
  X, Users, TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { adminService, type AdminSubscription, type AdminPlan } from '@/lib/adminService';

type ClinicSubscription = AdminSubscription;

const PLAN_CONFIG = {
  trial: { label: 'تجريبية', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: Gift, price: 'مجاني' },
  starter: { label: 'المبتدئة', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: CreditCard, price: '75,000 د.ع/شهر' },
  pro: { label: 'الاحترافية', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: Crown, price: '150,000 د.ع/شهر' },
  business: { label: 'المؤسسية', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', icon: Building2, price: '300,000 د.ع/شهر' },
};

const STATUS_CONFIG = {
  active: { label: 'نشط', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 },
  frozen: { label: 'مجمّد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: Snowflake },
  expired: { label: 'منتهي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  cancelled: { label: 'ملغي', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: X },
};

function getDaysRemaining(expiresAt: string): number {
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function SubscriptionManagement() {
  const { toast } = useToast();
  const [subscriptions, setSubscriptions] = useState<ClinicSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'frozen' | 'expired' | 'cancelled'>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'trial' | 'starter' | 'pro' | 'business'>('all');
  const [sortBy, setSortBy] = useState<'expiresAt' | 'totalPaid' | 'clinicName'>('expiresAt');
  const [extendModal, setExtendModal] = useState<ClinicSubscription | null>(null);
  const [changePlanModal, setChangePlanModal] = useState<ClinicSubscription | null>(null);
  const [extendDays, setExtendDays] = useState(7);
  const [newPlan, setNewPlan] = useState<AdminPlan>('starter');
  const [showExpiringSoon, setShowExpiringSoon] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      setSubscriptions(await adminService.getSubscriptions());
    } catch (error) {
      toast({ title: 'خطأ', description: error instanceof Error ? error.message : 'تعذر تحميل الاشتراكات' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  // Stats
  const totalActive = subscriptions.filter(s => s.status === 'active').length;
  const totalTrials = subscriptions.filter(s => s.plan === 'trial').length;
  const totalFrozen = subscriptions.filter(s => s.status === 'frozen').length;
  const totalExpired = subscriptions.filter(s => s.status === 'expired').length;
  const expiringSoon = subscriptions.filter(s => s.status === 'active' && getDaysRemaining(s.expiresAt) <= 14 && getDaysRemaining(s.expiresAt) > 0);
  const totalRevenue = subscriptions.reduce((a, s) => a + s.totalPaid, 0);

  // Filter & Sort
  const filtered = subscriptions
    .filter(s => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return s.clinicName.includes(q) || s.ownerName.includes(q) || s.city.includes(q);
      }
      return true;
    })
    .filter(s => statusFilter === 'all' || s.status === statusFilter)
    .filter(s => planFilter === 'all' || s.plan === planFilter)
    .filter(s => {
      if (showExpiringSoon) {
        const days = getDaysRemaining(s.expiresAt);
        return s.status === 'active' && days <= 14 && days > 0;
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'expiresAt': return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
        case 'totalPaid': return b.totalPaid - a.totalPaid;
        default: return a.clinicName.localeCompare(b.clinicName, 'ar');
      }
    });

  const replaceSubscription = (updated: ClinicSubscription) => {
    setSubscriptions(prev => prev.map(s => s.id === updated.id ? updated : s));
  };

  const handleExtend = async () => {
    if (!extendModal) return;
    const updated = await adminService.updateSubscription(extendModal.id, { extendDays, status: 'active' });
    replaceSubscription(updated);
    toast({
      title: 'تم التمديد',
      description: `تم تمديد اشتراك "${extendModal.clinicName}" بـ ${extendDays} يوم — محفوظ في MySQL`,
    });
    setExtendModal(null);
    setExtendDays(7);
  };

  const handleChangePlan = async () => {
    if (!changePlanModal) return;
    const newExpiresAt = new Date();
    newExpiresAt.setMonth(newExpiresAt.getMonth() + (newPlan === 'business' ? 12 : newPlan === 'pro' ? 6 : 3));
    const updated = await adminService.updateSubscription(changePlanModal.id, {
      plan: newPlan,
      status: 'active',
      expiresAt: newExpiresAt.toISOString(),
    });
    replaceSubscription(updated);
    toast({
      title: 'تم تغيير الباقة',
      description: `"${changePlanModal.clinicName}" — الباقة الجديدة: ${PLAN_CONFIG[newPlan].label}`,
    });
    setChangePlanModal(null);
  };

  const handleFreeze = async (sub: ClinicSubscription) => {
    replaceSubscription(await adminService.updateSubscription(sub.id, { status: 'frozen' }));
    toast({ title: 'تم تجميد الاشتراك', description: `${sub.clinicName} — مجمّد مؤقتًا في MySQL` });
  };

  const handleActivate = async (sub: ClinicSubscription) => {
    replaceSubscription(await adminService.updateSubscription(sub.id, { status: 'active' }));
    toast({ title: 'تم التفعيل', description: `${sub.clinicName} — أصبح نشطًا` });
  };

  const handleCancel = async (sub: ClinicSubscription) => {
    replaceSubscription(await adminService.updateSubscription(sub.id, { status: 'cancelled' }));
    toast({ title: 'تم إلغاء الاشتراك', description: `${sub.clinicName} — تم الإلغاء في MySQL` });
  };

  if (loading) return <div className="p-6 text-center text-sm text-muted-foreground">جارِ تحميل الاشتراكات من MySQL...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
            <Crown className="size-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">إدارة الاشتراكات</h2>
            <p className="text-xs text-muted-foreground">تحكم بحالة ومدة اشتراكات جميع العيادات</p>
          </div>
        </div>
        {expiringSoon.length > 0 && (
          <Button
            variant={showExpiringSoon ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setShowExpiringSoon(!showExpiringSoon)}
          >
            <AlertTriangle className="size-3.5" />
            {expiringSoon.length} تنتهي قريبًا
          </Button>
        )}
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle2 className="size-3.5 text-green-600" />
            </div>
          </div>
          <p className="text-xl font-bold tabular-nums">{totalActive}</p>
          <p className="text-[10px] text-muted-foreground">اشتراك نشط</p>
        </div>
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Gift className="size-3.5 text-green-600" />
            </div>
          </div>
          <p className="text-xl font-bold tabular-nums">{totalTrials}</p>
          <p className="text-[10px] text-muted-foreground">تجريبية</p>
        </div>
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Snowflake className="size-3.5 text-blue-600" />
            </div>
          </div>
          <p className="text-xl font-bold tabular-nums">{totalFrozen}</p>
          <p className="text-[10px] text-muted-foreground">مجمّدة</p>
        </div>
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <XCircle className="size-3.5 text-red-600" />
            </div>
          </div>
          <p className="text-xl font-bold tabular-nums">{totalExpired}</p>
          <p className="text-[10px] text-muted-foreground">منتهية</p>
        </div>
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Timer className="size-3.5 text-amber-600" />
            </div>
          </div>
          <p className="text-xl font-bold tabular-nums">{expiringSoon.length}</p>
          <p className="text-[10px] text-muted-foreground">تنتهي قريبًا</p>
        </div>
        <div className="p-3.5 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="size-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <TrendingUp className="size-3.5 text-emerald-600" />
            </div>
          </div>
          <p className="text-lg font-bold tabular-nums">{(totalRevenue / 1000000).toFixed(1)}M</p>
          <p className="text-[10px] text-muted-foreground">إجمالي المدفوعات (د.ع)</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-4 rounded-xl border bg-card space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم، المالك، أو المدينة..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pr-9"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-xs"
            onClick={() => setSortBy(sortBy === 'expiresAt' ? 'totalPaid' : sortBy === 'totalPaid' ? 'clinicName' : 'expiresAt')}
          >
            <ArrowUpDown className="size-3" />
            {sortBy === 'expiresAt' ? 'الأقرب انتهاءً' : sortBy === 'totalPaid' ? 'الأعلى دفعًا' : 'أبجدي'}
          </Button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Status filter */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground ml-1">الحالة:</span>
            {(['all', 'active', 'frozen', 'expired', 'cancelled'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                  statusFilter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {s === 'all' ? 'الكل' : STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>

          {/* Plan filter */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground ml-1">الباقة:</span>
            {(['all', 'trial', 'starter', 'pro', 'business'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPlanFilter(p)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                  planFilter === p ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {p === 'all' ? 'الكل' : PLAN_CONFIG[p].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs text-muted-foreground">
        عرض <span className="font-semibold text-foreground">{filtered.length}</span> من {subscriptions.length} اشتراك
      </p>

      {/* Subscriptions List */}
      <div className="space-y-3">
        {filtered.map(sub => {
          const planInfo = PLAN_CONFIG[sub.plan];
          const statusInfo = STATUS_CONFIG[sub.status];
          const StatusIcon = statusInfo.icon;
          const PlanIcon = planInfo.icon;
          const daysRemaining = getDaysRemaining(sub.expiresAt);
          const isExpiringSoon = sub.status === 'active' && daysRemaining <= 14 && daysRemaining > 0;
          const isExpired = daysRemaining <= 0;

          return (
            <div
              key={sub.id}
              className={`p-4 sm:p-5 rounded-xl border bg-card transition-all hover:shadow-md ${
                isExpiringSoon ? 'border-amber-300 dark:border-amber-700' :
                sub.status === 'frozen' ? 'opacity-80' :
                sub.status === 'expired' || sub.status === 'cancelled' ? 'opacity-60' : ''
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Clinic Info */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${
                    sub.status === 'active' ? 'bg-primary/10' : 'bg-muted'
                  }`}>
                    <Building2 className={`size-5 ${sub.status === 'active' ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm truncate">{sub.clinicName}</h3>
                      <Badge variant="secondary" className={`text-[9px] gap-0.5 ${statusInfo.color}`}>
                        <StatusIcon className="size-2.5" />
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="secondary" className={`text-[9px] gap-0.5 ${planInfo.color}`}>
                        <PlanIcon className="size-2.5" />
                        {planInfo.label}
                      </Badge>
                      {sub.trialExtended > 0 && (
                        <Badge variant="secondary" className="text-[9px] bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 gap-0.5">
                          <Plus className="size-2" />
                          +{sub.trialExtended} يوم
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <Users className="size-3" />
                        {sub.ownerName}
                      </span>
                      <span>{sub.city}</span>
                      <span className="flex items-center gap-1">
                        <CreditCard className="size-3" />
                        {planInfo.price}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dates & Status */}
                <div className="flex items-center gap-4 flex-wrap">
                  {/* Date Range */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <Calendar className="size-3" />
                      <span>بداية: <span className="font-medium text-foreground tabular-nums">{formatDate(sub.startDate)}</span></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <Clock className="size-3" />
                      <span>انتهاء: <span className={`font-medium tabular-nums ${
                        isExpired ? 'text-red-600' : isExpiringSoon ? 'text-amber-600' : 'text-foreground'
                      }`}>{formatDate(sub.expiresAt)}</span></span>
                    </div>
                  </div>

                  {/* Days Counter */}
                  <div className={`text-center px-3 py-2 rounded-xl min-w-[72px] ${
                    isExpired ? 'bg-red-100 dark:bg-red-900/20' :
                    isExpiringSoon ? 'bg-amber-100 dark:bg-amber-900/20' :
                    'bg-green-100 dark:bg-green-900/20'
                  }`}>
                    <p className={`text-lg font-bold tabular-nums ${
                      isExpired ? 'text-red-600' : isExpiringSoon ? 'text-amber-600' : 'text-green-600'
                    }`}>
                      {isExpired ? 0 : daysRemaining}
                    </p>
                    <p className="text-[9px] text-muted-foreground">
                      {isExpired ? 'منتهي' : 'يوم متبقي'}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    {/* Extend */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs h-8 text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/20"
                      onClick={() => setExtendModal(sub)}
                    >
                      <CalendarPlus className="size-3" />
                      <span className="hidden sm:inline">تمديد</span>
                    </Button>

                    {/* Change Plan */}
                    {sub.plan === 'trial' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-purple-600 border-purple-200 hover:bg-purple-50 dark:border-purple-800 dark:hover:bg-purple-900/20"
                        onClick={() => { setChangePlanModal(sub); setNewPlan('starter'); }}
                      >
                        <Zap className="size-3" />
                        <span className="hidden sm:inline">ترقية</span>
                      </Button>
                    )}
                    {sub.plan !== 'trial' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8"
                        onClick={() => { setChangePlanModal(sub); setNewPlan(sub.plan === 'starter' ? 'pro' : sub.plan === 'pro' ? 'business' : 'pro'); }}
                      >
                        <Crown className="size-3" />
                        <span className="hidden sm:inline">باقة</span>
                      </Button>
                    )}

                    {/* Freeze / Activate */}
                    {sub.status === 'active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-blue-600 border-blue-200 hover:bg-blue-50 dark:border-blue-800 dark:hover:bg-blue-900/20"
                        onClick={() => handleFreeze(sub)}
                      >
                        <Snowflake className="size-3" />
                      </Button>
                    )}
                    {(sub.status === 'frozen' || sub.status === 'expired') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/20"
                        onClick={() => handleActivate(sub)}
                      >
                        <Play className="size-3" />
                      </Button>
                    )}

                    {/* Cancel */}
                    {sub.status !== 'cancelled' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={() => handleCancel(sub)}
                      >
                        <XCircle className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Last Payment & Metrics */}
              <div className="flex items-center gap-4 mt-3 pt-3 border-t text-[10px] text-muted-foreground flex-wrap">
                {sub.lastPayment && (
                  <span>آخر دفعة: <span className="font-medium text-foreground">{formatDate(sub.lastPayment)}</span></span>
                )}
                <span>إجمالي المدفوعات: <span className="font-medium text-foreground">{sub.totalPaid > 0 ? `${(sub.totalPaid / 1000).toFixed(0)}K د.ع` : '—'}</span></span>
                <span>{sub.doctorsCount} طبيب</span>
                <span>{sub.appointmentsCount} حجز هذا الشهر</span>
                {sub.autoRenew && (
                  <Badge variant="secondary" className="text-[9px] gap-0.5 bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400">
                    <RotateCcw className="size-2" />
                    تجديد تلقائي
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="text-center py-12 rounded-xl border bg-card">
          <Crown className="size-10 text-muted-foreground/50 mx-auto mb-3" />
          <h3 className="font-semibold text-muted-foreground">لا توجد اشتراكات مطابقة</h3>
          <p className="text-xs text-muted-foreground mt-1">جرّب تعديل معايير البحث أو الفلاتر</p>
        </div>
      )}

      {/* Extend Modal */}
      {extendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setExtendModal(null)}>
          <div className="w-full max-w-md bg-card rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-2">
                <CalendarPlus className="size-4 text-green-600" />
                تمديد الاشتراك
              </h2>
              <Button variant="ghost" size="icon" className="size-7" onClick={() => setExtendModal(null)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-5 space-y-5">
              {/* Clinic Info */}
              <div className="p-4 rounded-xl bg-muted/50 border">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Building2 className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{extendModal.clinicName}</p>
                    <p className="text-[11px] text-muted-foreground">{extendModal.ownerName} — {extendModal.city}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <p className="text-[10px] text-muted-foreground">الباقة الحالية</p>
                    <p className="text-xs font-medium">{PLAN_CONFIG[extendModal.plan].label}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">ينتهي في</p>
                    <p className="text-xs font-medium tabular-nums">{formatDate(extendModal.expiresAt)}</p>
                  </div>
                </div>
                {extendModal.trialExtended > 0 && (
                  <p className="text-[10px] text-amber-600 mt-2">⚠️ تم تمديد هذا الاشتراك سابقًا بـ {extendModal.trialExtended} يوم</p>
                )}
              </div>

              {/* Extend Duration */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">مدة التمديد (بالأيام)</Label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    onClick={() => setExtendDays(Math.max(1, extendDays - 1))}
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    value={extendDays}
                    onChange={e => setExtendDays(Math.max(1, Math.min(365, parseInt(e.target.value) || 1)))}
                    className="text-center font-bold text-lg w-20 tabular-nums"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    onClick={() => setExtendDays(Math.min(365, extendDays + 1))}
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>

                {/* Quick select */}
                <div className="flex items-center gap-2 flex-wrap">
                  {[3, 7, 14, 30, 60, 90].map(d => (
                    <button
                      key={d}
                      onClick={() => setExtendDays(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        extendDays === d ? 'bg-primary text-white' : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {d} يوم
                    </button>
                  ))}
                </div>

                {/* New expiry preview */}
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-green-700 dark:text-green-300 font-medium">تاريخ الانتهاء الجديد:</span>
                    <span className="text-green-600 dark:text-green-400 font-bold tabular-nums">
                      {formatDate(new Date(new Date(extendModal.expiresAt).getTime() + extendDays * 24 * 60 * 60 * 1000).toISOString())}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 border-t flex gap-2">
              <Button onClick={handleExtend} className="gap-1.5 bg-gradient-to-l from-[#4CAF50] to-[#388E3C]">
                <CalendarPlus className="size-4" />
                تأكيد التمديد
              </Button>
              <Button variant="outline" onClick={() => setExtendModal(null)}>إلغاء</Button>
            </div>
          </div>
        </div>
      )}

      {/* Change Plan Modal */}
      {changePlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setChangePlanModal(null)}>
          <div className="w-full max-w-md bg-card rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-2">
                <Crown className="size-4 text-purple-600" />
                تغيير الباقة
              </h2>
              <Button variant="ghost" size="icon" className="size-7" onClick={() => setChangePlanModal(null)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-5 space-y-5">
              {/* Current */}
              <div className="p-3 rounded-lg bg-muted/50 border text-sm">
                <span className="text-muted-foreground">العيادة:</span>{' '}
                <span className="font-medium">{changePlanModal.clinicName}</span>
                <br />
                <span className="text-muted-foreground">الباقة الحالية:</span>{' '}
                <span className="font-medium">{PLAN_CONFIG[changePlanModal.plan].label}</span>
              </div>

              {/* Plan Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">اختر الباقة الجديدة</Label>
                <div className="space-y-2">
                  {(['starter', 'pro', 'business'] as const).map(plan => {
                    const info = PLAN_CONFIG[plan];
                    const PIcon = info.icon;
                    return (
                      <button
                        key={plan}
                        onClick={() => setNewPlan(plan)}
                        className={`w-full p-4 rounded-xl border-2 text-right transition-all flex items-center gap-3 ${
                          newPlan === plan
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'border-transparent bg-muted/50 hover:bg-muted'
                        }`}
                      >
                        <div className={`size-9 rounded-lg flex items-center justify-center ${
                          newPlan === plan ? 'bg-primary/10' : 'bg-muted'
                        }`}>
                          <PIcon className={`size-4 ${newPlan === plan ? 'text-primary' : 'text-muted-foreground'}`} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{info.label}</p>
                          <p className="text-[11px] text-muted-foreground">{info.price}</p>
                        </div>
                        {newPlan === plan && (
                          <CheckCircle2 className="size-5 text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-5 border-t flex gap-2">
              <Button onClick={handleChangePlan} className="gap-1.5 bg-gradient-to-l from-[#7C3AED] to-[#6D28D9]">
                <Crown className="size-4" />
                تأكيد التغيير
              </Button>
              <Button variant="outline" onClick={() => setChangePlanModal(null)}>إلغاء</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
