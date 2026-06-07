import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Settings, Save, ArrowRight, Moon, Sun,
  Bell, CreditCard, Wrench, Crown, Users, CalendarDays,
  FileText, Mail, MessageSquare, Phone, ToggleLeft, ToggleRight,
  AlertTriangle, CheckCircle2, Lock, RefreshCw,
  Smartphone, Zap, Server, Database, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/hooks/useTheme';
import { adminService } from '@/lib/adminService';

interface SubscriptionLimits {
  starter: { maxDoctors: number; maxAppointments: number; maxServices: number; storage: number };
  pro: { maxDoctors: number; maxAppointments: number; maxServices: number; storage: number };
  business: { maxDoctors: number; maxAppointments: number; maxServices: number; storage: number };
}

interface NotificationTemplate {
  id: string;
  name: string;
  channel: 'sms' | 'email' | 'whatsapp';
  subject: string;
  body: string;
  isActive: boolean;
}

interface PaymentGateway {
  id: string;
  name: string;
  icon: string;
  isEnabled: boolean;
  testMode: boolean;
  lastTransaction: string;
}

interface MaintenanceSettings {
  isEnabled: boolean;
  message: string;
  scheduledStart: string;
  scheduledEnd: string;
  allowAdminAccess: boolean;
  allowClinicDashboard: boolean;
  showCountdown: boolean;
  notifyUsers: boolean;
}

interface AdminPlatformSettings {
  subscription_limits?: SubscriptionLimits;
  notification_templates?: NotificationTemplate[];
  payment_gateways?: PaymentGateway[];
  maintenance_mode?: MaintenanceSettings;
}

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'limits' | 'notifications' | 'payments' | 'maintenance'>('limits');
  const [isSaving, setIsSaving] = useState(false);

  // Subscription Limits State
  const [limits, setLimits] = useState<SubscriptionLimits>({
    starter: { maxDoctors: 3, maxAppointments: 100, maxServices: 5, storage: 1 },
    pro: { maxDoctors: 10, maxAppointments: 500, maxServices: 15, storage: 5 },
    business: { maxDoctors: 50, maxAppointments: 5000, maxServices: 50, storage: 25 },
  });

  // Notification Templates State
  const [templates, setTemplates] = useState<NotificationTemplate[]>([
    {
      id: 'tpl-001', name: 'تأكيد الحجز', channel: 'sms',
      subject: 'تأكيد موعدك',
      body: 'مرحبًا {patient_name}، تم تأكيد موعدك يوم {date} الساعة {time} مع {doctor_name}. رقمك المرجعي: {ref_number}',
      isActive: true,
    },
    {
      id: 'tpl-002', name: 'تذكير بالموعد', channel: 'whatsapp',
      subject: 'تذكير بموعدك',
      body: 'تذكير: لديك موعد غدًا {date} الساعة {time} في {clinic_name}. لا تنسَ إحضار بطاقة الهوية.',
      isActive: true,
    },
    {
      id: 'tpl-003', name: 'إلغاء الحجز', channel: 'email',
      subject: 'تم إلغاء موعدك',
      body: 'عزيزي {patient_name}، نأسف لإبلاغك بأن موعدك يوم {date} قد تم إلغاؤه. يرجى التواصل معنا لإعادة الحجز.',
      isActive: true,
    },
    {
      id: 'tpl-004', name: 'ترحيب عيادة جديدة', channel: 'email',
      subject: 'مرحبًا بكم في Clinic Link',
      body: 'مرحبًا {clinic_name}، نرحب بانضمامكم لمنصة Clinic Link. حسابكم جاهز الآن على الخطة {plan_name}.',
      isActive: true,
    },
    {
      id: 'tpl-005', name: 'انتهاء الاشتراك', channel: 'sms',
      subject: 'تنبيه انتهاء الاشتراك',
      body: 'تنبيه: اشتراككم في Clinic Link ينتهي خلال 7 أيام. يرجى التجديد لتجنب إيقاف الخدمة.',
      isActive: false,
    },
  ]);

  // Payment Gateways State
  const [gateways, setGateways] = useState<PaymentGateway[]>([
    { id: 'gw-001', name: 'مدى (Mada)', icon: 'CreditCard', isEnabled: true, testMode: false, lastTransaction: '2024-12-20' },
    { id: 'gw-002', name: 'Apple Pay', icon: 'Smartphone', isEnabled: true, testMode: false, lastTransaction: '2024-12-19' },
    { id: 'gw-003', name: 'STC Pay', icon: 'Zap', isEnabled: true, testMode: true, lastTransaction: '2024-12-18' },
    { id: 'gw-004', name: 'تحويل بنكي', icon: 'Database', isEnabled: false, testMode: false, lastTransaction: '2024-11-05' },
    { id: 'gw-005', name: 'Visa / Mastercard', icon: 'CreditCard', isEnabled: true, testMode: false, lastTransaction: '2024-12-20' },
  ]);

  // Maintenance Mode State
  const [maintenance, setMaintenance] = useState<MaintenanceSettings>({
    isEnabled: false,
    message: 'المنصة قيد الصيانة حاليًا. سنعود قريبًا بإذن الله.',
    scheduledStart: '',
    scheduledEnd: '',
    allowAdminAccess: true,
    allowClinicDashboard: false,
    showCountdown: true,
    notifyUsers: true,
  });

  useEffect(() => {
    adminService.getSettings<AdminPlatformSettings>()
      .then(settings => {
        if (settings.subscription_limits) setLimits(settings.subscription_limits);
        if (settings.notification_templates) setTemplates(settings.notification_templates);
        if (settings.payment_gateways) setGateways(settings.payment_gateways);
        if (settings.maintenance_mode) setMaintenance(settings.maintenance_mode);
      })
      .catch(error => console.error('Failed to load admin settings from MySQL:', error));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await adminService.saveSettings({
        subscription_limits: limits,
        notification_templates: templates,
        payment_gateways: gateways,
        maintenance_mode: maintenance,
      });
      toast({ title: 'تم الحفظ', description: 'تم حفظ إعدادات المنصة في MySQL بنجاح' });
    } catch (error) {
      toast({ title: 'خطأ', description: error instanceof Error ? error.message : 'تعذر حفظ الإعدادات' });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTemplate = (id: string) => {
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, isActive: !t.isActive } : t));
  };

  const toggleGateway = (id: string) => {
    setGateways(prev => prev.map(g => g.id === id ? { ...g, isEnabled: !g.isEnabled } : g));
  };

  const toggleGatewayTestMode = (id: string) => {
    setGateways(prev => prev.map(g => g.id === id ? { ...g, testMode: !g.testMode } : g));
  };

  const tabs = [
    { id: 'limits' as const, label: 'حدود الاشتراك', icon: Crown },
    { id: 'notifications' as const, label: 'قوالب الإشعارات', icon: Bell },
    { id: 'payments' as const, label: 'بوابات الدفع', icon: CreditCard },
    { id: 'maintenance' as const, label: 'وضع الصيانة', icon: Wrench },
  ];

  const channelConfig = {
    sms: { label: 'SMS', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: Phone },
    email: { label: 'بريد إلكتروني', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', icon: Mail },
    whatsapp: { label: 'واتساب', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300', icon: MessageSquare },
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowRight className="size-4" />
              العودة للوحة
            </Link>
            <span className="text-muted-foreground/30">|</span>
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
                <Settings className="size-3.5 text-white" />
              </div>
              <h1 className="text-sm font-bold">إعدادات المنصة</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="size-8" onClick={toggleTheme}>
              {theme === 'light' ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
            </Button>
            <Button
              size="sm"
              className="gap-1.5 text-xs bg-gradient-to-l from-[#1E88E5] to-[#1565C0]"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? <RefreshCw className="size-3 animate-spin" /> : <Save className="size-3" />}
              {isSaving ? 'جارِ الحفظ...' : 'حفظ الإعدادات'}
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Tabs */}
          <div className="lg:w-56 shrink-0">
            <div className="sticky top-20 space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <tab.icon className="size-4" />
                  {tab.label}
                </button>
              ))}

              <div className="pt-4 mt-4 border-t">
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="size-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed">
                      التغييرات ستؤثر على جميع العيادات المسجلة في المنصة
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Subscription Limits Tab */}
            {activeTab === 'limits' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Crown className="size-5 text-primary" />
                    حدود الاشتراك الافتراضية
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    تحديد الحد الأقصى للموارد لكل خطة اشتراك
                  </p>
                </div>

                {(['starter', 'pro', 'business'] as const).map(tier => {
                  const tierLabels = { starter: 'المبتدئة', pro: 'الاحترافية', business: 'المؤسسية' };
                  const tierColors = {
                    starter: 'border-gray-200 dark:border-gray-700',
                    pro: 'border-blue-200 dark:border-blue-800',
                    business: 'border-purple-200 dark:border-purple-800',
                  };
                  const tierBadgeColors = {
                    starter: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
                    pro: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
                    business: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
                  };

                  return (
                    <div key={tier} className={`p-5 rounded-xl border ${tierColors[tier]} bg-card`}>
                      <div className="flex items-center gap-2 mb-4">
                        <Badge className={`text-xs ${tierBadgeColors[tier]}`}>
                          <Crown className="size-3 ml-1" />
                          {tierLabels[tier]}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground flex items-center gap-1">
                            <Users className="size-3" />
                            أقصى عدد أطباء
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            value={limits[tier].maxDoctors}
                            onChange={e => setLimits(prev => ({
                              ...prev,
                              [tier]: { ...prev[tier], maxDoctors: parseInt(e.target.value) || 0 }
                            }))}
                            className="h-9 text-center"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground flex items-center gap-1">
                            <CalendarDays className="size-3" />
                            حجوزات/شهر
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            value={limits[tier].maxAppointments}
                            onChange={e => setLimits(prev => ({
                              ...prev,
                              [tier]: { ...prev[tier], maxAppointments: parseInt(e.target.value) || 0 }
                            }))}
                            className="h-9 text-center"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground flex items-center gap-1">
                            <FileText className="size-3" />
                            أقصى خدمات
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            value={limits[tier].maxServices}
                            onChange={e => setLimits(prev => ({
                              ...prev,
                              [tier]: { ...prev[tier], maxServices: parseInt(e.target.value) || 0 }
                            }))}
                            className="h-9 text-center"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground flex items-center gap-1">
                            <Server className="size-3" />
                            تخزين (GB)
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            value={limits[tier].storage}
                            onChange={e => setLimits(prev => ({
                              ...prev,
                              [tier]: { ...prev[tier], storage: parseInt(e.target.value) || 0 }
                            }))}
                            className="h-9 text-center"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Quick Comparison */}
                <div className="p-4 rounded-xl bg-muted/50 border">
                  <h4 className="text-xs font-semibold text-muted-foreground mb-3">مقارنة سريعة</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b">
                          <th className="text-right py-2 pr-2 font-medium text-muted-foreground">الميزة</th>
                          <th className="text-center py-2 font-medium">المبتدئة</th>
                          <th className="text-center py-2 font-medium text-blue-600">الاحترافية</th>
                          <th className="text-center py-2 font-medium text-purple-600">المؤسسية</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-dashed">
                          <td className="py-2 pr-2 text-muted-foreground">أطباء</td>
                          <td className="text-center py-2 font-mono font-semibold">{limits.starter.maxDoctors}</td>
                          <td className="text-center py-2 font-mono font-semibold text-blue-600">{limits.pro.maxDoctors}</td>
                          <td className="text-center py-2 font-mono font-semibold text-purple-600">{limits.business.maxDoctors}</td>
                        </tr>
                        <tr className="border-b border-dashed">
                          <td className="py-2 pr-2 text-muted-foreground">حجوزات/شهر</td>
                          <td className="text-center py-2 font-mono font-semibold">{limits.starter.maxAppointments}</td>
                          <td className="text-center py-2 font-mono font-semibold text-blue-600">{limits.pro.maxAppointments}</td>
                          <td className="text-center py-2 font-mono font-semibold text-purple-600">{limits.business.maxAppointments}</td>
                        </tr>
                        <tr className="border-b border-dashed">
                          <td className="py-2 pr-2 text-muted-foreground">خدمات</td>
                          <td className="text-center py-2 font-mono font-semibold">{limits.starter.maxServices}</td>
                          <td className="text-center py-2 font-mono font-semibold text-blue-600">{limits.pro.maxServices}</td>
                          <td className="text-center py-2 font-mono font-semibold text-purple-600">{limits.business.maxServices}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-2 text-muted-foreground">تخزين</td>
                          <td className="text-center py-2 font-mono font-semibold">{limits.starter.storage} GB</td>
                          <td className="text-center py-2 font-mono font-semibold text-blue-600">{limits.pro.storage} GB</td>
                          <td className="text-center py-2 font-mono font-semibold text-purple-600">{limits.business.storage} GB</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Notification Templates Tab */}
            {activeTab === 'notifications' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Bell className="size-5 text-primary" />
                    قوالب الإشعارات
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    إدارة قوالب الرسائل المرسلة للمرضى والعيادات
                  </p>
                </div>

                {/* Variables Legend */}
                <div className="p-3 rounded-lg bg-muted/50 border">
                  <p className="text-[11px] font-medium text-muted-foreground mb-2">المتغيرات المتاحة:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['{patient_name}', '{clinic_name}', '{doctor_name}', '{date}', '{time}', '{ref_number}', '{plan_name}'].map(v => (
                      <code key={v} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-md font-mono">{v}</code>
                    ))}
                  </div>
                </div>

                {/* Templates List */}
                <div className="space-y-3">
                  {templates.map(template => {
                    const channel = channelConfig[template.channel];
                    const ChannelIcon = channel.icon;
                    return (
                      <div key={template.id} className={`p-4 rounded-xl border bg-card transition-all ${!template.isActive ? 'opacity-60' : ''}`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold">{template.name}</h4>
                            <Badge variant="secondary" className={`text-[10px] gap-0.5 ${channel.color}`}>
                              <ChannelIcon className="size-2.5" />
                              {channel.label}
                            </Badge>
                          </div>
                          <button
                            onClick={() => toggleTemplate(template.id)}
                            className="shrink-0"
                          >
                            {template.isActive ? (
                              <ToggleRight className="size-6 text-green-500" />
                            ) : (
                              <ToggleLeft className="size-6 text-muted-foreground" />
                            )}
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">العنوان</Label>
                            <Input
                              value={template.subject}
                              onChange={e => setTemplates(prev => prev.map(t => t.id === template.id ? { ...t, subject: e.target.value } : t))}
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">نص الرسالة</Label>
                            <textarea
                              value={template.body}
                              onChange={e => setTemplates(prev => prev.map(t => t.id === template.id ? { ...t, body: e.target.value } : t))}
                              className="w-full min-h-[60px] rounded-md border bg-background px-3 py-2 text-xs resize-y focus:outline-none focus:ring-2 focus:ring-ring"
                              rows={2}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Payment Gateways Tab */}
            {activeTab === 'payments' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <CreditCard className="size-5 text-primary" />
                    بوابات الدفع
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    تفعيل أو تعطيل وسائل الدفع المتاحة للعيادات
                  </p>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl border bg-card text-center">
                    <p className="text-2xl font-bold text-green-600">{gateways.filter(g => g.isEnabled).length}</p>
                    <p className="text-[11px] text-muted-foreground">بوابة مفعّلة</p>
                  </div>
                  <div className="p-3 rounded-xl border bg-card text-center">
                    <p className="text-2xl font-bold text-amber-600">{gateways.filter(g => g.testMode && g.isEnabled).length}</p>
                    <p className="text-[11px] text-muted-foreground">وضع تجريبي</p>
                  </div>
                  <div className="p-3 rounded-xl border bg-card text-center">
                    <p className="text-2xl font-bold text-muted-foreground">{gateways.filter(g => !g.isEnabled).length}</p>
                    <p className="text-[11px] text-muted-foreground">معطّلة</p>
                  </div>
                </div>

                {/* Gateways List */}
                <div className="space-y-3">
                  {gateways.map(gateway => {
                    const GatewayIcon = gateway.icon === 'Smartphone' ? Smartphone :
                      gateway.icon === 'Zap' ? Zap :
                      gateway.icon === 'Database' ? Database : CreditCard;

                    return (
                      <div key={gateway.id} className={`p-4 rounded-xl border bg-card transition-all ${!gateway.isEnabled ? 'opacity-60' : ''}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`size-10 rounded-lg flex items-center justify-center ${
                              gateway.isEnabled ? 'bg-primary/10' : 'bg-muted'
                            }`}>
                              <GatewayIcon className={`size-5 ${gateway.isEnabled ? 'text-primary' : 'text-muted-foreground'}`} />
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold flex items-center gap-2">
                                {gateway.name}
                                {gateway.testMode && gateway.isEnabled && (
                                  <Badge variant="secondary" className="text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                    تجريبي
                                  </Badge>
                                )}
                              </h4>
                              <p className="text-[11px] text-muted-foreground">
                                آخر معاملة: {gateway.lastTransaction}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Test Mode Toggle */}
                            {gateway.isEnabled && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-muted-foreground">تجريبي</span>
                                <button onClick={() => toggleGatewayTestMode(gateway.id)}>
                                  {gateway.testMode ? (
                                    <ToggleRight className="size-5 text-amber-500" />
                                  ) : (
                                    <ToggleLeft className="size-5 text-muted-foreground" />
                                  )}
                                </button>
                              </div>
                            )}

                            {/* Enable Toggle */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-muted-foreground">تفعيل</span>
                              <button onClick={() => toggleGateway(gateway.id)}>
                                {gateway.isEnabled ? (
                                  <ToggleRight className="size-6 text-green-500" />
                                ) : (
                                  <ToggleLeft className="size-6 text-muted-foreground" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Security Notice */}
                <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10">
                  <div className="flex items-start gap-2.5">
                    <Lock className="size-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-medium text-blue-800 dark:text-blue-300">ملاحظة أمنية</p>
                      <p className="text-[11px] text-blue-700/80 dark:text-blue-400/80 mt-0.5">
                        جميع المعاملات المالية مشفرة ومتوافقة مع معايير PCI DSS. المفاتيح السرية محفوظة في بيئة آمنة.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Maintenance Mode Tab */}
            {activeTab === 'maintenance' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Wrench className="size-5 text-primary" />
                    وضع الصيانة
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    تفعيل وضع الصيانة يمنع الوصول للمنصة مؤقتًا
                  </p>
                </div>

                {/* Main Toggle */}
                <div className={`p-5 rounded-xl border-2 transition-all ${
                  maintenance.isEnabled
                    ? 'border-red-300 dark:border-red-700 bg-red-50/50 dark:bg-red-900/10'
                    : 'border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-900/10'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {maintenance.isEnabled ? (
                        <div className="size-12 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                          <AlertTriangle className="size-6 text-red-600" />
                        </div>
                      ) : (
                        <div className="size-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                          <CheckCircle2 className="size-6 text-green-600" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-base">
                          {maintenance.isEnabled ? 'المنصة في وضع الصيانة' : 'المنصة تعمل بشكل طبيعي'}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {maintenance.isEnabled
                            ? 'المستخدمون لا يمكنهم الوصول حاليًا'
                            : 'جميع الخدمات متاحة للمستخدمين'}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant={maintenance.isEnabled ? 'destructive' : 'default'}
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setMaintenance(prev => ({ ...prev, isEnabled: !prev.isEnabled }))}
                    >
                      {maintenance.isEnabled ? (
                        <>
                          <Activity className="size-3.5" />
                          إيقاف الصيانة
                        </>
                      ) : (
                        <>
                          <Wrench className="size-3.5" />
                          تفعيل الصيانة
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Maintenance Settings */}
                <div className="p-5 rounded-xl border bg-card space-y-4">
                  <h4 className="text-sm font-semibold">إعدادات الصيانة</h4>

                  {/* Message */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">رسالة الصيانة المعروضة</Label>
                    <textarea
                      value={maintenance.message}
                      onChange={e => setMaintenance(prev => ({ ...prev, message: e.target.value }))}
                      className="w-full min-h-[80px] rounded-md border bg-background px-3 py-2 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-ring"
                      rows={3}
                    />
                  </div>

                  {/* Scheduled Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">بداية الصيانة المجدولة</Label>
                      <Input
                        type="datetime-local"
                        value={maintenance.scheduledStart}
                        onChange={e => setMaintenance(prev => ({ ...prev, scheduledStart: e.target.value }))}
                        className="h-9 text-xs"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">نهاية الصيانة المتوقعة</Label>
                      <Input
                        type="datetime-local"
                        value={maintenance.scheduledEnd}
                        onChange={e => setMaintenance(prev => ({ ...prev, scheduledEnd: e.target.value }))}
                        className="h-9 text-xs"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Options */}
                  <div className="space-y-3 pt-3 border-t">
                    <h5 className="text-xs font-semibold text-muted-foreground">خيارات إضافية</h5>

                    <ToggleOption
                      label="السماح بدخول المالك"
                      description="المالك يستطيع الوصول أثناء الصيانة"
                      isActive={maintenance.allowAdminAccess}
                      onToggle={() => setMaintenance(prev => ({ ...prev, allowAdminAccess: !prev.allowAdminAccess }))}
                    />
                    <ToggleOption
                      label="السماح بلوحة العيادات"
                      description="أصحاب العيادات يمكنهم الوصول للوحة التحكم"
                      isActive={maintenance.allowClinicDashboard}
                      onToggle={() => setMaintenance(prev => ({ ...prev, allowClinicDashboard: !prev.allowClinicDashboard }))}
                    />
                    <ToggleOption
                      label="عرض عداد تنازلي"
                      description="عرض الوقت المتبقي للمستخدمين"
                      isActive={maintenance.showCountdown}
                      onToggle={() => setMaintenance(prev => ({ ...prev, showCountdown: !prev.showCountdown }))}
                    />
                    <ToggleOption
                      label="إشعار المستخدمين"
                      description="إرسال إشعار للعيادات قبل بدء الصيانة"
                      isActive={maintenance.notifyUsers}
                      onToggle={() => setMaintenance(prev => ({ ...prev, notifyUsers: !prev.notifyUsers }))}
                    />
                  </div>
                </div>

                {/* Preview */}
                {maintenance.isEnabled && (
                  <div className="p-6 rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700 bg-amber-50/30 dark:bg-amber-900/10 text-center">
                    <Wrench className="size-8 text-amber-600 mx-auto mb-3" />
                    <h3 className="font-bold text-base mb-1">معاينة صفحة الصيانة</h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">{maintenance.message}</p>
                    {maintenance.scheduledEnd && (
                      <p className="text-xs text-amber-600 mt-3 font-medium">
                        العودة المتوقعة: {new Date(maintenance.scheduledEnd).toLocaleString('ar-SA')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleOption({ label, description, isActive, onToggle }: {
  label: string; description: string; isActive: boolean; onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{description}</p>
      </div>
      <button onClick={onToggle}>
        {isActive ? (
          <ToggleRight className="size-6 text-green-500" />
        ) : (
          <ToggleLeft className="size-6 text-muted-foreground" />
        )}
      </button>
    </div>
  );
}
