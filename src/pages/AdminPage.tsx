import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield, Building2, Users, DollarSign, Search, Filter,
  Snowflake, Play, Pencil, Eye, Trash2, X, Save, ChevronDown,
  AlertTriangle, CheckCircle2, XCircle,
  Crown, Clock, MapPin, Phone, Mail, Globe, LogOut, Moon, Sun,
  ArrowUpDown, Stethoscope, CalendarDays, Settings, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/hooks/useTheme';
import AdminAnalytics from '@/components/features/AdminAnalytics';
import { adminService, type AdminClinic, type AdminPlan } from '@/lib/adminService';

const STATUS_CONFIG = {
  active: { label: 'نشطة', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 },
  frozen: { label: 'مجمّدة', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: Snowflake },
  suspended: { label: 'موقوفة', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
  pending: { label: 'بانتظار التفعيل', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300', icon: Clock },
};

const TIER_CONFIG = {
  trial: { label: 'تجريبية', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  starter: { label: 'المبتدئة', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
  pro: { label: 'الاحترافية', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  business: { label: 'المؤسسية', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
};

const CITIES = ['الكل', 'بغداد', 'البصرة', 'أربيل', 'النجف', 'كربلاء', 'الموصل', 'السليمانية', 'الحلة', 'كركوك'];

export default function AdminPage() {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'frozen' | 'suspended' | 'pending'>('all');
  const [cityFilter, setCityFilter] = useState('الكل');
  const [tierFilter, setTierFilter] = useState<'all' | AdminPlan>('all');
  const [sortBy, setSortBy] = useState<'name' | 'revenue' | 'appointments' | 'createdAt'>('revenue');
  const [editingClinic, setEditingClinic] = useState<AdminClinic | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedClinic, setSelectedClinic] = useState<AdminClinic | null>(null);

  const loadClinics = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setClinics(await adminService.getClinics());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'تعذر تحميل العيادات';
      setLoadError(message);
      toast({ title: 'خطأ', description: message });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadClinics();
  }, [loadClinics]);

  // Stats
  const totalClinics = clinics.length;
  const activeClinics = clinics.filter(c => c.status === 'active').length;
  const frozenClinics = clinics.filter(c => c.status === 'frozen' || c.status === 'suspended').length;
  const totalRevenue = clinics.reduce((a, c) => a + c.revenue, 0);
  const totalAppointments = clinics.reduce((a, c) => a + c.appointmentsThisMonth, 0);
  const totalDoctors = clinics.reduce((a, c) => a + c.doctorsCount, 0);

  // Filtering
  const filteredClinics = clinics
    .filter(c => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return c.name.includes(q) || c.slug.includes(q) || c.email.includes(q) || c.ownerName.includes(q) || c.city.includes(q);
      }
      return true;
    })
    .filter(c => statusFilter === 'all' || c.status === statusFilter)
    .filter(c => cityFilter === 'الكل' || c.city === cityFilter)
    .filter(c => tierFilter === 'all' || c.subscriptionTier === tierFilter)
    .sort((a, b) => {
      switch (sortBy) {
        case 'revenue': return b.revenue - a.revenue;
        case 'appointments': return b.appointmentsThisMonth - a.appointmentsThisMonth;
        case 'createdAt': return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default: return a.name.localeCompare(b.name, 'ar');
      }
    });

  const updateClinicState = (updated: AdminClinic) => {
    setClinics(prev => prev.map(c => c.id === updated.id ? updated : c));
    setSelectedClinic(prev => prev?.id === updated.id ? updated : prev);
  };

  const handleFreeze = async (id: string) => {
    const clinic = clinics.find(c => c.id === id);
    if (!clinic) return;
    const newStatus = clinic.status === 'active' ? 'frozen' : 'active';
    const updated = await adminService.updateClinic(id, { status: newStatus });
    updateClinicState(updated);
    toast({
      title: newStatus === 'frozen' ? 'تم تجميد العيادة' : 'تم تفعيل العيادة',
      description: `${clinic.name} — تم تحديث الحالة في MySQL`,
    });
  };

  const handleSuspend = async (id: string) => {
    const clinic = clinics.find(c => c.id === id);
    if (!clinic) return;
    const updated = await adminService.updateClinic(id, { status: 'suspended' });
    updateClinicState(updated);
    toast({ title: 'تم إيقاف العيادة', description: `${clinic.name} — تم حفظ الإيقاف في MySQL` });
  };

  const handleActivate = async (id: string) => {
    const clinic = clinics.find(c => c.id === id);
    if (!clinic) return;
    const updated = await adminService.updateClinic(id, { status: 'active' });
    updateClinicState(updated);
    toast({ title: 'تم التفعيل', description: `${clinic.name} — أصبحت نشطة الآن` });
  };

  const handleDelete = async (id: string) => {
    const clinic = clinics.find(c => c.id === id);
    await adminService.deleteClinic(id);
    setClinics(prev => prev.filter(c => c.id !== id));
    setConfirmDeleteId(null);
    toast({ title: 'تم الحذف', description: `تم حذف "${clinic?.name}" من قاعدة البيانات` });
  };

  const handleSaveEdit = async () => {
    if (!editingClinic) return;
    const updated = await adminService.updateClinic(editingClinic.id, editingClinic);
    updateClinicState(updated);
    setEditingClinic(null);
    toast({ title: 'تم التحديث', description: 'تم حفظ تعديلات العيادة في MySQL' });
  };

  const handleLogout = async () => {
    await adminService.logout();
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl">
        <div className="text-center space-y-3">
          <RefreshCw className="size-8 animate-spin mx-auto text-primary" />
          <p className="text-sm text-muted-foreground">جارِ تحميل بيانات الأدمن من MySQL...</p>
          <p className="text-xs text-muted-foreground" dir="ltr">GET /api/admin/clinics</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6" dir="rtl">
        <div className="max-w-xl w-full rounded-2xl border bg-card p-6 shadow-lg space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="size-6 text-red-500 mt-1" />
            <div className="space-y-1">
              <h1 className="text-lg font-bold">تعذر تحميل بيانات الأدمن من MySQL</h1>
              <p className="text-sm text-muted-foreground">الواجهة تعمل، لكن طلب بيانات الأدمن فشل أو انتهت مهلته.</p>
            </div>
          </div>
          <pre className="text-xs bg-muted rounded-lg p-3 overflow-auto text-left whitespace-pre-wrap" dir="ltr">{loadError}</pre>
          <div className="rounded-lg bg-muted/60 p-3 text-xs space-y-1">
            <p>افتح هذا الرابط للتشخيص:</p>
            <code dir="ltr" className="block">http://localhost:8080/api/health</code>
            <p>إذا كانت mysql=false فالمشكلة من ملف .env أو MySQL.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={loadClinics} className="gap-2"><RefreshCw className="size-4" /> إعادة المحاولة</Button>
            <Button variant="outline" onClick={() => navigate('/admin/login')}>العودة لتسجيل الدخول</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
              <Shield className="size-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold">Clinic Link — لوحة المالك</h1>
              <p className="text-[10px] text-muted-foreground">إدارة المنصة والعيادات</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="size-8" onClick={toggleTheme}>
              {theme === 'light' ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
            </Button>
            <Link to="/admin/subscriptions">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
                <Crown className="size-3.5" />
                الاشتراكات
              </Button>
            </Link>
            <Link to="/admin/settings">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
                <Settings className="size-3.5" />
                الإعدادات
              </Button>
            </Link>
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={handleLogout}>
              <LogOut className="size-3.5" />
              خروج
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard icon={Building2} label="إجمالي العيادات" value={totalClinics} color="bg-blue-500" />
          <StatCard icon={CheckCircle2} label="نشطة" value={activeClinics} color="bg-green-500" />
          <StatCard icon={Snowflake} label="مجمّدة/موقوفة" value={frozenClinics} color="bg-red-500" />
          <StatCard icon={DollarSign} label="الإيرادات الشهرية" value={`${(totalRevenue / 1000000).toFixed(0)}M`} color="bg-emerald-500" suffix="د.ع" />
          <StatCard icon={CalendarDays} label="حجوزات الشهر" value={totalAppointments} color="bg-purple-500" />
          <StatCard icon={Stethoscope} label="إجمالي الأطباء" value={totalDoctors} color="bg-orange-500" />
        </div>

        {/* Analytics Section */}
        <AdminAnalytics />

        {/* Search & Filters */}
        <div className="p-4 rounded-xl border bg-card space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم، الرابط، الإيميل، المالك، أو المدينة..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pr-9 text-right"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="size-3.5" />
              فلاتر
              <ChevronDown className={`size-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </Button>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs"
                onClick={() => setSortBy(sortBy === 'revenue' ? 'appointments' : sortBy === 'appointments' ? 'createdAt' : sortBy === 'createdAt' ? 'name' : 'revenue')}
              >
                <ArrowUpDown className="size-3" />
                {sortBy === 'revenue' ? 'الأعلى إيرادًا' : sortBy === 'appointments' ? 'الأكثر حجوزات' : sortBy === 'createdAt' ? 'الأحدث' : 'أبجدي'}
              </Button>
            </div>
          </div>

          {showFilters && (
            <div className="flex items-center gap-3 flex-wrap pt-2 border-t animate-in fade-in slide-in-from-top-1">
              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">الحالة:</span>
                {(['all', 'active', 'frozen', 'suspended', 'pending'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      statusFilter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {s === 'all' ? 'الكل' : STATUS_CONFIG[s].label}
                  </button>
                ))}
              </div>

              {/* City Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">المدينة:</span>
                <select
                  value={cityFilter}
                  onChange={e => setCityFilter(e.target.value)}
                  className="h-7 rounded-md border bg-background px-2 text-xs text-right"
                >
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Tier Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">الخطة:</span>
                {(['all', 'trial', 'starter', 'pro', 'business'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTierFilter(t)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      tierFilter === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {t === 'all' ? 'الكل' : TIER_CONFIG[t].label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            عرض <span className="font-semibold text-foreground">{filteredClinics.length}</span> من {clinics.length} عيادة
          </p>
        </div>

        {/* Clinics Table/Cards */}
        <div className="space-y-3">
          {filteredClinics.map(clinic => {
            const statusInfo = STATUS_CONFIG[clinic.status];
            const StatusIcon = statusInfo.icon;
            const tierInfo = TIER_CONFIG[clinic.subscriptionTier];

            return (
              <div
                key={clinic.id}
                className={`p-4 sm:p-5 rounded-xl border bg-card transition-all hover:shadow-md ${
                  clinic.status === 'frozen' || clinic.status === 'suspended' ? 'opacity-75' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Clinic Avatar */}
                  <div className={`size-12 rounded-xl flex items-center justify-center shrink-0 ${
                    clinic.status === 'active' ? 'bg-primary/10' : 'bg-muted'
                  }`}>
                    <Building2 className={`size-5 ${clinic.status === 'active' ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm">{clinic.name}</h3>
                      <Badge variant="secondary" className={`text-[10px] gap-0.5 ${statusInfo.color}`}>
                        <StatusIcon className="size-2.5" />
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="secondary" className={`text-[10px] ${tierInfo.color}`}>
                        <Crown className="size-2.5 ml-0.5" />
                        {tierInfo.label}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <Globe className="size-3" />
                        /{clinic.slug}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" />
                        {clinic.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Stethoscope className="size-3" />
                        {clinic.specialty}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="size-3" />
                        {clinic.ownerName}
                      </span>
                    </div>

                    {/* Metrics Row */}
                    <div className="flex items-center gap-4 mt-3 flex-wrap">
                      <MetricChip icon={Users} label="أطباء" value={clinic.doctorsCount} />
                      <MetricChip icon={CalendarDays} label="حجوزات" value={clinic.appointmentsThisMonth} />
                      <MetricChip icon={DollarSign} label="إيراد" value={`${(clinic.revenue / 1000000).toFixed(1)}M`} suffix="د.ع" />
                      <MetricChip icon={Clock} label="آخر نشاط" value={clinic.lastActivity} isDate />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs h-8"
                      onClick={() => setSelectedClinic(clinic)}
                    >
                      <Eye className="size-3" />
                      <span className="hidden sm:inline">تفاصيل</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs h-8"
                      onClick={() => setEditingClinic({ ...clinic })}
                    >
                      <Pencil className="size-3" />
                      <span className="hidden sm:inline">تعديل</span>
                    </Button>

                    {clinic.status === 'active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-blue-600 border-blue-200 hover:bg-blue-50 dark:border-blue-800 dark:hover:bg-blue-900/20"
                        onClick={() => handleFreeze(clinic.id)}
                      >
                        <Snowflake className="size-3" />
                        <span className="hidden sm:inline">تجميد</span>
                      </Button>
                    )}

                    {(clinic.status === 'frozen' || clinic.status === 'suspended' || clinic.status === 'pending') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/20"
                        onClick={() => handleActivate(clinic.id)}
                      >
                        <Play className="size-3" />
                        <span className="hidden sm:inline">تفعيل</span>
                      </Button>
                    )}

                    {clinic.status === 'active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
                        onClick={() => handleSuspend(clinic.id)}
                      >
                        <XCircle className="size-3" />
                      </Button>
                    )}

                    {/* Delete */}
                    {confirmDeleteId === clinic.id ? (
                      <div className="flex items-center gap-1 animate-in fade-in">
                        <Button variant="destructive" size="sm" className="h-7 text-[10px] px-2" onClick={() => handleDelete(clinic.id)}>
                          تأكيد
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-[10px] px-2" onClick={() => setConfirmDeleteId(null)}>
                          <X className="size-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={() => setConfirmDeleteId(clinic.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredClinics.length === 0 && (
          <div className="text-center py-16 rounded-xl border bg-card">
            <div className="size-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Building2 className="size-7 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-muted-foreground">لا توجد نتائج</h3>
            <p className="text-sm text-muted-foreground mt-1">جرّب تعديل معايير البحث أو الفلاتر</p>
          </div>
        )}
      </div>

      {/* Edit Clinic Modal */}
      {editingClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setEditingClinic(null)}>
          <div className="w-full max-w-lg bg-card rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-2">
                <Pencil className="size-4 text-primary" />
                تعديل بيانات العيادة
              </h2>
              <Button variant="ghost" size="icon" className="size-7" onClick={() => setEditingClinic(null)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">اسم العيادة</Label>
                  <Input
                    value={editingClinic.name}
                    onChange={e => setEditingClinic({ ...editingClinic, name: e.target.value })}
                    className="text-right"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">الرابط (Slug)</Label>
                  <Input
                    value={editingClinic.slug}
                    onChange={e => setEditingClinic({ ...editingClinic, slug: e.target.value })}
                    dir="ltr"
                    className="text-left"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">التخصص</Label>
                  <Input
                    value={editingClinic.specialty}
                    onChange={e => setEditingClinic({ ...editingClinic, specialty: e.target.value })}
                    className="text-right"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">المدينة</Label>
                  <select
                    value={editingClinic.city}
                    onChange={e => setEditingClinic({ ...editingClinic, city: e.target.value })}
                    className="w-full h-9 rounded-md border bg-background px-3 text-sm text-right"
                  >
                    {CITIES.filter(c => c !== 'الكل').map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">الهاتف</Label>
                  <Input
                    value={editingClinic.phone}
                    onChange={e => setEditingClinic({ ...editingClinic, phone: e.target.value })}
                    dir="ltr"
                    className="text-left"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">البريد الإلكتروني</Label>
                  <Input
                    value={editingClinic.email}
                    onChange={e => setEditingClinic({ ...editingClinic, email: e.target.value })}
                    dir="ltr"
                    className="text-left"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">خطة الاشتراك</Label>
                  <select
                    value={editingClinic.subscriptionTier}
                    onChange={e => setEditingClinic({ ...editingClinic, subscriptionTier: e.target.value as AdminPlan })}
                    className="w-full h-9 rounded-md border bg-background px-3 text-sm text-right"
                  >
                    <option value="trial">تجريبية</option>
                    <option value="starter">المبتدئة</option>
                    <option value="pro">الاحترافية</option>
                    <option value="business">المؤسسية</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">الحالة</Label>
                  <select
                    value={editingClinic.status}
                    onChange={e => setEditingClinic({ ...editingClinic, status: e.target.value as AdminClinic['status'] })}
                    className="w-full h-9 rounded-md border bg-background px-3 text-sm text-right"
                  >
                    <option value="active">نشطة</option>
                    <option value="frozen">مجمّدة</option>
                    <option value="suspended">موقوفة</option>
                    <option value="pending">بانتظار التفعيل</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">اسم المالك</Label>
                  <Input
                    value={editingClinic.ownerName}
                    onChange={e => setEditingClinic({ ...editingClinic, ownerName: e.target.value })}
                    className="text-right"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 border-t flex gap-2">
              <Button onClick={handleSaveEdit} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                <Save className="size-4" />
                حفظ التعديلات
              </Button>
              <Button variant="outline" onClick={() => setEditingClinic(null)}>إلغاء</Button>
            </div>
          </div>
        </div>
      )}

      {/* Clinic Detail Panel */}
      {selectedClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setSelectedClinic(null)}>
          <div className="w-full max-w-md bg-card rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between bg-gradient-to-l from-[#1E88E5]/10 to-transparent">
              <h2 className="font-bold flex items-center gap-2">
                <Eye className="size-4 text-primary" />
                تفاصيل العيادة
              </h2>
              <Button variant="ghost" size="icon" className="size-7" onClick={() => setSelectedClinic(null)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Header */}
              <div className="text-center">
                <div className="size-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Building2 className="size-6 text-primary" />
                </div>
                <h3 className="font-bold text-lg">{selectedClinic.name}</h3>
                <p className="text-xs text-muted-foreground">{selectedClinic.specialty}</p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <Badge variant="secondary" className={`text-[10px] ${STATUS_CONFIG[selectedClinic.status].color}`}>
                    {STATUS_CONFIG[selectedClinic.status].label}
                  </Badge>
                  <Badge variant="secondary" className={`text-[10px] ${TIER_CONFIG[selectedClinic.subscriptionTier].color}`}>
                    {TIER_CONFIG[selectedClinic.subscriptionTier].label}
                  </Badge>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-3">
                <DetailItem icon={Globe} label="الرابط" value={`/${selectedClinic.slug}`} />
                <DetailItem icon={MapPin} label="المدينة" value={selectedClinic.city} />
                <DetailItem icon={Phone} label="الهاتف" value={selectedClinic.phone} />
                <DetailItem icon={Mail} label="الإيميل" value={selectedClinic.email} />
                <DetailItem icon={Users} label="المالك" value={selectedClinic.ownerName} />
                <DetailItem icon={Clock} label="تاريخ الانضمام" value={selectedClinic.createdAt} />
              </div>

              {/* Performance */}
              <div className="pt-3 border-t">
                <h4 className="text-xs font-semibold text-muted-foreground mb-3">أداء الشهر الحالي</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <p className="text-xl font-bold text-primary tabular-nums">{selectedClinic.doctorsCount}</p>
                    <p className="text-[10px] text-muted-foreground">أطباء</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <p className="text-xl font-bold text-green-600 tabular-nums">{selectedClinic.appointmentsThisMonth}</p>
                    <p className="text-[10px] text-muted-foreground">حجز</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <p className="text-xl font-bold text-emerald-600 tabular-nums">{(selectedClinic.revenue / 1000000).toFixed(1)}M</p>
                    <p className="text-[10px] text-muted-foreground">إيراد (د.ع)</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="pt-3 border-t flex gap-2 flex-wrap">
                {selectedClinic.status === 'active' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-xs text-blue-600 border-blue-200"
                    onClick={() => { handleFreeze(selectedClinic.id); setSelectedClinic(null); }}
                  >
                    <Snowflake className="size-3" /> تجميد
                  </Button>
                )}
                {selectedClinic.status !== 'active' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-xs text-green-600 border-green-200"
                    onClick={() => { handleActivate(selectedClinic.id); setSelectedClinic(null); }}
                  >
                    <Play className="size-3" /> تفعيل
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 text-xs"
                  onClick={() => { setSelectedClinic(null); setEditingClinic({ ...selectedClinic }); }}
                >
                  <Pencil className="size-3" /> تعديل
                </Button>
                <Link to={`/clinic/${selectedClinic.slug}`} target="_blank">
                  <Button variant="outline" size="sm" className="gap-1 text-xs">
                    <Eye className="size-3" /> معاينة الصفحة
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, suffix }: {
  icon: typeof Building2; label: string; value: number | string; color: string; suffix?: string;
}) {
  return (
    <div className="p-4 rounded-xl border bg-card hover:shadow-md transition-shadow">
      <div className={`size-9 rounded-lg ${color} flex items-center justify-center mb-3`}>
        <Icon className="size-4 text-white" />
      </div>
      <p className="text-xl font-bold tabular-nums">
        {value}
        {suffix && <span className="text-[10px] font-normal text-muted-foreground mr-1">{suffix}</span>}
      </p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function MetricChip({ icon: Icon, label, value, suffix, isDate }: {
  icon: typeof Users; label: string; value: number | string; suffix?: string; isDate?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <Icon className="size-3 text-muted-foreground" />
      <span className="text-muted-foreground">{label}:</span>
      <span className={`font-semibold ${isDate ? 'font-mono text-[11px]' : 'tabular-nums'}`}>
        {value}{suffix && <span className="text-[10px] font-normal text-muted-foreground mr-0.5">{suffix}</span>}
      </span>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof Globe; label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-muted/40">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="size-3 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground">{label}</span>
      </div>
      <p className="text-xs font-medium truncate">{value}</p>
    </div>
  );
}
