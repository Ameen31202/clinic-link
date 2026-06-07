import { useState, useEffect } from 'react';
import {
  MessageSquare, Phone, Key, Send, CheckCircle2, XCircle,
  Bell, Clock, CalendarDays, UserX, AlertTriangle, RefreshCw,
  Save, TestTube2, ToggleLeft, ToggleRight, Globe, Lock,
  Smartphone, FileText, Zap, Settings, Eye, Copy, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiGet, apiPost, apiPut } from '@/lib/api';
import { clinicService } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

interface WhatsAppConfig {
  provider: 'whatsapp_business' | 'twilio' | 'ultramsg' | 'wati';
  phoneNumber: string;
  apiKey: string;
  apiKeyConfigured?: boolean;
  apiKeyMasked?: string;
  instanceId: string;
  isConnected: boolean;
  lastSync: string;
}

interface NotificationTemplate {
  id: string;
  name: string;
  description: string;
  trigger: string;
  body: string;
  isActive: boolean;
  delay?: string;
  icon: typeof Bell;
}

interface NotificationLog {
  id: string;
  patient: string;
  phone: string;
  template: string;
  status: 'delivered' | 'failed' | 'pending' | string;
  time: string;
  error?: string;
}

interface WhatsAppTestResult {
  error?: string;
}

export default function WhatsAppSettings() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'config' | 'templates' | 'logs'>('config');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const clinicId = clinicService.getActiveClinicId() || 'clinic-001';

  const [config, setConfig] = useState<WhatsAppConfig>({
    provider: 'whatsapp_business',
    phoneNumber: '',
    apiKey: '',
    instanceId: '',
    isConnected: false,
    lastSync: '',
  });

  const [templates, setTemplates] = useState<NotificationTemplate[]>(() => [
      {
        id: 'tpl-confirm',
        name: 'تأكيد الحجز',
        description: 'يُرسل فور تأكيد الموعد',
        trigger: 'عند تأكيد الحجز',
        body: 'مرحبًا {patient_name} 👋\n\nتم تأكيد موعدك في {clinic_name}\n📅 التاريخ: {date}\n🕐 الوقت: {time}\n👨‍⚕️ الطبيب: {doctor_name}\n📋 رقمك المرجعي: {ref_number}\n\nنراك قريبًا! ✨',
        isActive: true,
        icon: CheckCircle2,
      },
      {
        id: 'tpl-reminder-24h',
        name: 'تذكير قبل 24 ساعة',
        description: 'يُرسل قبل الموعد بيوم',
        trigger: 'قبل 24 ساعة من الموعد',
        body: 'تذكير 🔔\n\nمرحبًا {patient_name}، لديك موعد غدًا:\n📅 {date} — الساعة {time}\n🏥 {clinic_name}\n👨‍⚕️ {doctor_name}\n\n📌 يرجى إحضار بطاقة الهوية والتقارير السابقة.\n\nللإلغاء أو التأجيل، تواصل معنا على: {clinic_phone}',
        isActive: true,
        delay: '24 ساعة قبل الموعد',
        icon: Clock,
      },
      {
        id: 'tpl-reminder-2h',
        name: 'تذكير قبل ساعتين',
        description: 'يُرسل قبل الموعد بساعتين',
        trigger: 'قبل ساعتين من الموعد',
        body: 'تنبيه ⏰\n\n{patient_name}، موعدك بعد ساعتين!\n🕐 الساعة {time}\n📍 {clinic_name}\n\nنحن بانتظارك 🙏',
        isActive: true,
        delay: '2 ساعة قبل الموعد',
        icon: AlertTriangle,
      },
      {
        id: 'tpl-cancel',
        name: 'إلغاء الموعد',
        description: 'يُرسل عند إلغاء الموعد',
        trigger: 'عند إلغاء الحجز',
        body: 'مرحبًا {patient_name}\n\nتم إلغاء موعدك يوم {date} الساعة {time}.\n\nلإعادة الحجز، زر الرابط:\n{booking_link}\n\nشكرًا لتفهمك 🙏',
        isActive: true,
        icon: XCircle,
      },
      {
        id: 'tpl-noshow',
        name: 'عدم الحضور',
        description: 'يُرسل إذا لم يحضر المريض',
        trigger: 'بعد 30 دقيقة من الموعد بدون حضور',
        body: '{patient_name}، لاحظنا عدم حضورك لموعدك اليوم الساعة {time}.\n\nإذا كان لديك ظرف طارئ، يمكنك إعادة الحجز:\n{booking_link}\n\nصحتك تهمنا 💙',
        isActive: false,
        delay: '30 دقيقة بعد الموعد',
        icon: UserX,
      },
      {
        id: 'tpl-queue-called',
        name: 'استدعاء الدور',
        description: 'يُرسل عندما يتم استدعاء المريض في الطابور',
        trigger: 'عند استدعاء الدور',
        body: 'مرحبًا {patient_name}\n\nتم استدعاء دورك الآن في {clinic_name}.\n👨‍⚕️ الطبيب: {doctor_name}\n🚪 الغرفة: {room_number}\n🔢 رقمك: {queue_number}\n\nيرجى التوجه إلى الاستقبال/الغرفة.',
        isActive: true,
        icon: Bell,
      },
      {
        id: 'tpl-followup',
        name: 'متابعة بعد الزيارة',
        description: 'يُرسل بعد انتهاء الزيارة',
        trigger: 'بعد 24 ساعة من الزيارة',
        body: 'مرحبًا {patient_name} 💙\n\nنأمل أنك بخير بعد زيارتك لـ {clinic_name}.\n\nإذا كان لديك أي استفسار، لا تتردد بالتواصل.\n\n⭐ نسعد بتقييمك:\n{review_link}\n\nسلامتك تهمنا!',
        isActive: true,
        delay: '24 ساعة بعد الزيارة',
        icon: CalendarDays,
      },
  ]);

  const [logs, setLogs] = useState<NotificationLog[]>([]);

  const iconForTemplate = (id: string) => {
    if (id.includes('reminder-24h')) return Clock;
    if (id.includes('reminder-2h')) return AlertTriangle;
    if (id.includes('cancel')) return XCircle;
    if (id.includes('noshow')) return UserX;
    if (id.includes('queue-called')) return Bell;
    if (id.includes('followup')) return CalendarDays;
    return CheckCircle2;
  };

  useEffect(() => {
    apiGet<{ config: WhatsAppConfig | null; templates: Array<Omit<NotificationTemplate, 'icon'>>; logs: NotificationLog[] }>(`/clinics/${encodeURIComponent(clinicId)}/whatsapp`)
      .then(data => {
        if (data.config) setConfig(data.config);
        if (data.templates?.length) {
          setTemplates(data.templates.map(t => ({ ...t, trigger: t.trigger || '', icon: iconForTemplate(t.id) })) as NotificationTemplate[]);
        }
        if (data.logs) setLogs(data.logs);
      })
      .catch(error => console.error('Failed to load WhatsApp settings from MySQL:', error));
  }, [clinicId]);

  const PROVIDERS = [
    { id: 'whatsapp_business', name: 'Meta Cloud API', description: 'الخيار الرسمي: Access Token + Phone Number ID' },
    { id: 'twilio', name: 'Twilio', description: 'Account SID + Auth Token + WhatsApp Sender' },
    { id: 'ultramsg', name: 'UltraMsg', description: 'Instance ID + Token' },
    { id: 'wati', name: 'WATI', description: 'API Base URL + Bearer Token' },
  ];

  const providerLabels = {
    whatsapp_business: { phone: 'رقم الواتساب الظاهر للمرضى', instance: 'Phone Number ID من Meta', api: 'Meta Permanent/Temporary Access Token', placeholderPhone: '+9647700000000', placeholderInstance: '123456789012345', placeholderApi: 'EAAG...' },
    twilio: { phone: 'Twilio WhatsApp Sender', instance: 'Twilio Account SID', api: 'Twilio Auth Token', placeholderPhone: 'whatsapp:+14155238886', placeholderInstance: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', placeholderApi: 'auth_token' },
    ultramsg: { phone: 'رقم واتساب الحساب', instance: 'UltraMsg Instance ID', api: 'UltraMsg Token', placeholderPhone: '+9647700000000', placeholderInstance: 'instance1150', placeholderApi: 'token' },
    wati: { phone: 'رقم واتساب الحساب', instance: 'WATI API Base URL', api: 'WATI Bearer Token', placeholderPhone: '+9647700000000', placeholderInstance: 'https://live-mt-server.wati.io/xxxxx', placeholderApi: 'Bearer token' },
  } as const;

  const providerLabel = providerLabels[config.provider];

  const handleSaveConfig = async () => {
    if (config.provider === 'whatsapp_business' && config.instanceId && !/^\d{6,}$/.test(config.instanceId.trim())) {
      toast({ variant: 'destructive', title: 'بيانات غير صحيحة', description: 'Phone Number ID من Meta يكون أرقام فقط، وليس بريدًا إلكترونيًا أو رقم هاتف.' });
      return;
    }
    setIsSaving(true);
    try {
      const saved = await apiPut<WhatsAppConfig>(`/clinics/${encodeURIComponent(clinicId)}/whatsapp/config`, config);
      setConfig(saved);
      toast({ title: 'تم الحفظ', description: 'تم حفظ إعدادات الواتساب في MySQL' });
    } catch (error) {
      toast({ title: 'خطأ', description: getErrorMessage(error, 'تعذر حفظ إعدادات الواتساب') });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestMessage = async () => {
    if (!testPhone.trim()) {
      toast({ title: 'خطأ', description: 'أدخل رقم الهاتف للاختبار' });
      return;
    }
    if (!config.isConnected) {
      toast({ title: 'غير متصل', description: 'يرجى إعداد وحفظ بيانات الاتصال أولاً' });
      return;
    }
    setIsTesting(true);
    try {
      const result = await apiPost<{ sent: boolean; result?: WhatsAppTestResult }>(`/clinics/${encodeURIComponent(clinicId)}/whatsapp/test`, { phone: testPhone });
      toast({ title: result.sent ? 'تم الإرسال الحقيقي' : 'فشل الإرسال', description: result.sent ? `تم إرسال رسالة واتساب إلى ${testPhone}` : (result.result?.error || 'فشل الإرسال من المزوّد') });
    } catch (error) {
      toast({ variant: 'destructive', title: 'فشل الإرسال', description: getErrorMessage(error, 'تعذر إرسال رسالة واتساب') });
    } finally {
      setIsTesting(false);
    }
  };

  const toggleTemplate = (id: string) => {
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, isActive: !t.isActive } : t));
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const deliveredCount = logs.filter(l => l.status === 'delivered').length;
  const failedCount = logs.filter(l => l.status === 'failed').length;
  const pendingCount = logs.filter(l => l.status === 'pending').length;

  return (
    <div className="space-y-6 max-w-5xl" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-md">
              <MessageSquare className="size-5 text-white" />
            </div>
            إشعارات الواتساب
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            إعداد وإدارة الإشعارات التلقائية للمرضى عبر واتساب
          </p>
        </div>

        {/* Connection Status */}
        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
          config.isConnected
            ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
            : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
        }`}>
          <div className={`size-2.5 rounded-full ${config.isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          <span className={`text-xs font-medium ${config.isConnected ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
            {config.isConnected ? 'متصل' : 'غير متصل'}
          </span>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <Send className="size-4 text-green-600" />
            <span className="text-xs text-muted-foreground">تم الإرسال</span>
          </div>
          <p className="text-2xl font-bold text-green-600 tabular-nums">{deliveredCount}</p>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="size-4 text-amber-600" />
            <span className="text-xs text-muted-foreground">قيد الانتظار</span>
          </div>
          <p className="text-2xl font-bold text-amber-600 tabular-nums">{pendingCount}</p>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="size-4 text-red-600" />
            <span className="text-xs text-muted-foreground">فشل</span>
          </div>
          <p className="text-2xl font-bold text-red-600 tabular-nums">{failedCount}</p>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="size-4 text-blue-600" />
            <span className="text-xs text-muted-foreground">قوالب نشطة</span>
          </div>
          <p className="text-2xl font-bold text-blue-600 tabular-nums">{templates.filter(t => t.isActive).length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border w-fit">
        {([
          { id: 'config' as const, label: 'الإعدادات', icon: Settings },
          { id: 'templates' as const, label: 'القوالب', icon: FileText },
          { id: 'logs' as const, label: 'سجل الإرسال', icon: Bell },
        ]).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="size-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Config Tab */}
      {activeTab === 'config' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {/* Provider Selection */}
          <div className="p-5 rounded-xl border bg-card space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Globe className="size-4 text-primary" />
              مزوّد الخدمة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROVIDERS.map(provider => (
                <button
                  key={provider.id}
                  onClick={() => setConfig(prev => ({ ...prev, provider: provider.id as WhatsAppConfig['provider'] }))}
                  className={`p-4 rounded-xl border text-right transition-all ${
                    config.provider === provider.id
                      ? 'border-green-500 bg-green-50/50 dark:bg-green-900/10 ring-1 ring-green-500/20'
                      : 'hover:border-muted-foreground/30 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm">{provider.name}</h4>
                    {config.provider === provider.id && (
                      <CheckCircle2 className="size-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{provider.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* API Configuration */}
          <div className="p-5 rounded-xl border bg-card space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Key className="size-4 text-primary" />
              بيانات الاتصال
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Phone className="size-3 text-muted-foreground" />
                  {providerLabel.phone}
                </Label>
                <Input
                  dir="ltr"
                  className="text-left h-10"
                  placeholder={providerLabel.placeholderPhone}
                  value={config.phoneNumber}
                  onChange={e => setConfig(prev => ({ ...prev, phoneNumber: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Smartphone className="size-3 text-muted-foreground" />
                  {providerLabel.instance}
                </Label>
                <Input
                  dir="ltr"
                  className="text-left h-10"
                  placeholder={providerLabel.placeholderInstance}
                  value={config.instanceId}
                  onChange={e => setConfig(prev => ({ ...prev, instanceId: e.target.value }))}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Lock className="size-3 text-muted-foreground" />
                  {providerLabel.api}
                </Label>
                <div className="relative">
                  <Input
                    dir="ltr"
                    type={showApiKey ? 'text' : 'password'}
                    className="text-left h-10 pl-20"
                    placeholder={config.apiKeyConfigured ? 'مفتاح محفوظ ومشفّر — اكتب مفتاحًا جديدًا فقط للتغيير' : providerLabel.placeholderApi}
                    value={config.apiKey}
                    onChange={e => setConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  />
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Eye className="size-3.5" />
                    </button>
                    {config.apiKey && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(config.apiKey, 'api')}
                        className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {copiedField === 'api' ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  لا يتم عرض المفتاح بعد الحفظ؛ يخزن مشفرًا في MySQL. اترك الحقل فارغًا إذا لا تريد تغييره.
                </p>
              </div>
            </div>

            {/* Save & Test */}
            <div className="flex items-center gap-3 pt-3 border-t">
              <Button
                onClick={handleSaveConfig}
                disabled={isSaving}
                className="gap-2 bg-gradient-to-l from-green-600 to-emerald-600 hover:opacity-90"
              >
                {isSaving ? <RefreshCw className="size-4 animate-spin" /> : <Save className="size-4" />}
                {isSaving ? 'جارِ الحفظ...' : 'حفظ والاتصال'}
              </Button>

              {config.isConnected && config.lastSync && (
                <span className="text-[11px] text-muted-foreground">
                  آخر اتصال: {config.lastSync}
                </span>
              )}
            </div>
          </div>

          {/* Test Message */}
          <div className="p-5 rounded-xl border bg-card space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <TestTube2 className="size-4 text-primary" />
              إرسال رسالة اختبارية
            </h3>
            <p className="text-xs text-muted-foreground">
              أرسل رسالة تجريبية للتأكد من صحة الإعدادات
            </p>

            <div className="flex items-center gap-3">
              <Input
                dir="ltr"
                className="text-left h-10 max-w-[240px]"
                placeholder="+9647700000000"
                value={testPhone}
                onChange={e => setTestPhone(e.target.value)}
              />
              <Button
                variant="outline"
                onClick={handleTestMessage}
                disabled={isTesting || !config.isConnected}
                className="gap-2"
              >
                {isTesting ? <RefreshCw className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {isTesting ? 'جارِ الإرسال...' : 'إرسال اختبار'}
              </Button>
            </div>

            {!config.isConnected && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="size-3" />
                يجب حفظ الإعدادات أولاً لتفعيل الاتصال
              </p>
            )}
          </div>

          {/* Webhook Info */}
          <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10">
            <div className="flex items-start gap-3">
              <Zap className="size-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-blue-800 dark:text-blue-300">رابط Webhook (لاستقبال الردود)</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <code className="text-[11px] bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded font-mono text-blue-700 dark:text-blue-300">
                    https://cliniclink.app/api/whatsapp/webhook
                  </code>
                  <button
                    onClick={() => copyToClipboard('https://cliniclink.app/api/whatsapp/webhook', 'webhook')}
                    className="text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    {copiedField === 'webhook' ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
                  </button>
                </div>
                <p className="text-[10px] text-blue-600/80 dark:text-blue-400/80 mt-1.5">
                  أضف هذا الرابط في إعدادات المزوّد لاستقبال ردود المرضى وتأكيدات التسليم
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          {/* Variables Legend */}
          <div className="p-3.5 rounded-xl bg-muted/50 border">
            <p className="text-xs font-medium text-muted-foreground mb-2">المتغيرات المتاحة في القوالب:</p>
            <div className="flex flex-wrap gap-1.5">
              {['{patient_name}', '{clinic_name}', '{doctor_name}', '{date}', '{time}', '{ref_number}', '{clinic_phone}', '{room_number}', '{queue_number}', '{booking_link}', '{review_link}'].map(v => (
                <code key={v} className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-md font-mono">{v}</code>
              ))}
            </div>
          </div>

          {/* Templates */}
          {templates.map(template => {
            const IconComp = template.icon;
            return (
              <div
                key={template.id}
                className={`p-5 rounded-xl border bg-card transition-all ${!template.isActive ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`size-9 rounded-lg flex items-center justify-center ${
                      template.isActive ? 'bg-green-100 dark:bg-green-900/30' : 'bg-muted'
                    }`}>
                      <IconComp className={`size-4 ${template.isActive ? 'text-green-600' : 'text-muted-foreground'}`} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold">{template.name}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-muted-foreground">{template.description}</span>
                        {template.delay && (
                          <Badge variant="secondary" className="text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                            <Clock className="size-2.5 ml-0.5" />
                            {template.delay}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => toggleTemplate(template.id)}>
                    {template.isActive ? (
                      <ToggleRight className="size-7 text-green-500" />
                    ) : (
                      <ToggleLeft className="size-7 text-muted-foreground" />
                    )}
                  </button>
                </div>

                {/* Template Body */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">نص الرسالة</Label>
                  <textarea
                    value={template.body}
                    onChange={e => setTemplates(prev => prev.map(t => t.id === template.id ? { ...t, body: e.target.value } : t))}
                    className="w-full min-h-[100px] rounded-lg border bg-muted/30 px-4 py-3 text-xs leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 font-mono"
                    dir="rtl"
                    rows={4}
                  />
                </div>

                {/* Trigger Info */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                  <Zap className="size-3 text-amber-500" />
                  <span className="text-[11px] text-muted-foreground">
                    يُفعَّل: <span className="font-medium text-foreground">{template.trigger}</span>
                  </span>
                </div>
              </div>
            );
          })}

          {/* Save Templates */}
          <div className="flex justify-end">
            <Button
              onClick={async () => {
                const saved = await apiPut<Array<Omit<NotificationTemplate, 'icon'>>>(`/clinics/${encodeURIComponent(clinicId)}/whatsapp/templates`, { templates });
                setTemplates(saved.map(t => ({ ...t, trigger: t.trigger || '', icon: iconForTemplate(t.id) })) as NotificationTemplate[]);
                toast({ title: 'تم الحفظ', description: 'تم حفظ قوالب الإشعارات في MySQL' });
              }}
              className="gap-2 bg-gradient-to-l from-green-600 to-emerald-600 hover:opacity-90"
            >
              <Save className="size-4" />
              حفظ القوالب
            </Button>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="p-5 rounded-xl border bg-card">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <Bell className="size-4 text-primary" />
              سجل الإشعارات المرسلة
            </h3>

            <div className="divide-y">
              {logs.map(log => (
                <div key={log.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                      log.status === 'delivered' ? 'bg-green-100 dark:bg-green-900/30' :
                      log.status === 'failed' ? 'bg-red-100 dark:bg-red-900/30' :
                      'bg-amber-100 dark:bg-amber-900/30'
                    }`}>
                      {log.status === 'delivered' ? <CheckCircle2 className="size-3.5 text-green-600" /> :
                       log.status === 'failed' ? <XCircle className="size-3.5 text-red-600" /> :
                       <Clock className="size-3.5 text-amber-600" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{log.patient}</p>
                      <p className="text-[11px] text-muted-foreground">{log.template}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-muted-foreground font-mono">{log.phone}</span>
                    <Badge variant="secondary" className={`text-[10px] ${
                      log.status === 'delivered' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                      log.status === 'failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                    }`}>
                      {log.status === 'delivered' ? 'تم التسليم' : log.status === 'failed' ? 'فشل' : 'قيد الانتظار'}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground font-mono w-28 text-left">{log.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="p-4 rounded-xl bg-muted/50 border text-center">
            <p className="text-xs text-muted-foreground">
              يتم تحديث السجل تلقائيًا مع كل إشعار جديد. يُحفظ آخر 100 رسالة.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
