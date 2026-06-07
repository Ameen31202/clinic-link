import { useState, useEffect, useCallback } from 'react';
import {
  Building2, Phone, Mail, MapPin, Camera, Save, Clock,
  CreditCard, Crown,
  CheckCircle2, AlertCircle, Upload, Globe, Shield,
  MessageCircle, Send, Instagram, Facebook, Navigation, Link as LinkIcon,
  Loader2, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { clinicService, type Clinic } from '@/lib/clinicService';
import { uploadBase64 } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { SPECIALTIES } from '@/constants/mockData';

const DAYS = [
  { key: 'sunday', label: 'الأحد' },
  { key: 'monday', label: 'الاثنين' },
  { key: 'tuesday', label: 'الثلاثاء' },
  { key: 'wednesday', label: 'الأربعاء' },
  { key: 'thursday', label: 'الخميس' },
  { key: 'friday', label: 'الجمعة' },
  { key: 'saturday', label: 'السبت' },
];

const IRAQI_CITIES = [
  'بغداد', 'البصرة', 'أربيل', 'النجف', 'كربلاء', 'الموصل',
  'السليمانية', 'الحلة', 'كركوك', 'الناصرية', 'الديوانية',
  'العمارة', 'الكوت', 'الرمادي', 'الفلوجة', 'سامراء', 'تكريت', 'دهوك',
];

interface WorkingHour {
  day: string;
  isActive: boolean;
  startTime: string;
  endTime: string;
}

interface SocialLinks {
  whatsapp: string;
  telegram: string;
  instagram: string;
  facebook: string;
  googleMaps: string;
  waze: string;
  website: string;
  tiktok: string;
}

const DEFAULT_WORKING_HOURS: WorkingHour[] = [
  { day: 'sunday', isActive: true, startTime: '09:00', endTime: '17:00' },
  { day: 'monday', isActive: true, startTime: '09:00', endTime: '17:00' },
  { day: 'tuesday', isActive: true, startTime: '09:00', endTime: '17:00' },
  { day: 'wednesday', isActive: true, startTime: '09:00', endTime: '17:00' },
  { day: 'thursday', isActive: true, startTime: '09:00', endTime: '14:00' },
  { day: 'friday', isActive: false, startTime: '00:00', endTime: '00:00' },
  { day: 'saturday', isActive: false, startTime: '00:00', endTime: '00:00' },
];

const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  whatsapp: '',
  telegram: '',
  instagram: '',
  facebook: '',
  googleMaps: '',
  waze: '',
  website: '',
  tiktok: '',
};

export default function SettingsPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<'profile' | 'social' | 'hours' | 'subscription'>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clinic, setClinic] = useState<Clinic | null>(null);

  // Profile state
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Working hours state
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>(DEFAULT_WORKING_HOURS);

  // Social links state
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);

  // Logo upload
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const loadClinicData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const activeClinic = await clinicService.getActiveClinic(user.id);
      if (activeClinic) {
        setClinic(activeClinic);
        setName(activeClinic.name);
        setSpecialty(activeClinic.specialty);
        setCity(activeClinic.city);
        setAddress(activeClinic.address || '');
        setPhone(activeClinic.phone || '');
        setEmail(activeClinic.email || '');
        setDescription(activeClinic.description || '');
        setLogoUrl(activeClinic.logo_url || '');

        // Load working hours
        if (activeClinic.working_hours && Array.isArray(activeClinic.working_hours)) {
          setWorkingHours(activeClinic.working_hours as unknown as WorkingHour[]);
        }

        // Load social links
        if (activeClinic.social_links && typeof activeClinic.social_links === 'object') {
          setSocialLinks({ ...DEFAULT_SOCIAL_LINKS, ...(activeClinic.social_links as unknown as SocialLinks) });
        }
      }
    } catch (err) {
      console.error('Error loading clinic data:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل تحميل بيانات العيادة' });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    loadClinicData();
  }, [loadClinicData]);

  const handleSaveProfile = async () => {
    if (!clinic) return;
    if (!name.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'اسم العيادة مطلوب' });
      return;
    }
    if (!specialty) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'التخصص مطلوب' });
      return;
    }
    if (!city) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'المدينة مطلوبة' });
      return;
    }

    setSaving(true);
    try {
      const updated = await clinicService.updateClinic(clinic.id, {
        name: name.trim(),
        specialty,
        city,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        description: description.trim() || null,
        logo_url: logoUrl.trim() || null,
      });
      setClinic(updated);
      toast({ title: 'تم الحفظ', description: 'تم تحديث بيانات العيادة بنجاح' });
    } catch (err: unknown) {
      console.error('Error saving profile:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل حفظ البيانات') });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHours = async () => {
    if (!clinic) return;
    setSaving(true);
    try {
      const updated = await clinicService.updateClinic(clinic.id, {
        working_hours: workingHours as unknown as Record<string, unknown>,
      });
      setClinic(updated);
      toast({ title: 'تم الحفظ', description: 'تم تحديث ساعات العمل بنجاح' });
    } catch (err: unknown) {
      console.error('Error saving hours:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل حفظ ساعات العمل') });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSocial = async () => {
    if (!clinic) return;
    setSaving(true);
    try {
      const updated = await clinicService.updateClinic(clinic.id, {
        social_links: socialLinks as unknown as Record<string, unknown>,
      });
      setClinic(updated);
      toast({ title: 'تم الحفظ', description: 'تم تحديث بيانات التواصل بنجاح' });
    } catch (err: unknown) {
      console.error('Error saving social:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل حفظ بيانات التواصل') });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !clinic) return;

    if (file.size > 2 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'حجم الملف يجب أن يكون أقل من 2MB' });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يُرجى اختيار ملف صورة' });
      return;
    }

    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('فشل قراءة الملف'));
        reader.readAsDataURL(file);
      });

      const uploaded = await uploadBase64(dataUrl, file.name);
      setLogoUrl(uploaded.url);
      toast({ title: 'تم التحميل', description: 'تم رفع الشعار — احفظ التغييرات لتطبيقه' });
    } catch (err) {
      console.error('Logo upload error:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الشعار' });
    } finally {
      setUploadingLogo(false);
    }
  };

  const updateWorkingHour = (index: number, field: keyof WorkingHour, value: string | boolean) => {
    setWorkingHours(prev => prev.map((h, i) => i === index ? { ...h, [field]: value } : h));
  };

  const sections = [
    { id: 'profile' as const, label: 'الملف التعريفي', icon: Building2 },
    { id: 'social' as const, label: 'التواصل والموقع', icon: LinkIcon },
    { id: 'hours' as const, label: 'ساعات العمل', icon: Clock },
    { id: 'subscription' as const, label: 'الاشتراك', icon: CreditCard },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل الإعدادات...</p>
        </div>
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <Building2 className="size-10 text-muted-foreground mx-auto" />
          <h2 className="text-lg font-bold">لا توجد عيادة نشطة</h2>
          <p className="text-sm text-muted-foreground">أنشئ عيادة جديدة أو اختر عيادة من قائمة عياداتك</p>
        </div>
      </div>
    );
  }

  const currentLogoUrl = logoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinic.name)}&background=1E88E5&color=fff&size=200`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">إعدادات العيادة</h1>
        <p className="text-sm text-muted-foreground">إدارة بيانات عيادة <span className="font-medium text-foreground">{clinic.name}</span></p>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-1.5 p-1 rounded-lg bg-muted overflow-x-auto">
        {sections.map(section => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                activeSection === section.id
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="size-4" />
              {section.label}
            </button>
          );
        })}
      </div>

      {/* Profile Section */}
      {activeSection === 'profile' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {/* Logo Upload */}
          <div className="p-6 rounded-xl border bg-card">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Camera className="size-4 text-primary" />
              شعار العيادة
            </h2>
            <div className="flex items-center gap-5">
              <div className="relative group">
                <img
                  src={currentLogoUrl}
                  alt="شعار العيادة"
                  className="size-20 rounded-xl object-cover border-2 border-muted"
                />
                <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  {uploadingLogo ? (
                    <Loader2 className="size-5 text-white animate-spin" />
                  ) : (
                    <Upload className="size-5 text-white" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                  />
                </label>
              </div>
              <div>
                <p className="text-sm font-medium">تغيير الشعار</p>
                <p className="text-xs text-muted-foreground mt-1">يُفضل صورة مربعة بحد أدنى 200×200 بكسل</p>
                <p className="text-xs text-muted-foreground">الصيغ المدعومة: JPG, PNG, WebP (حد أقصى 2MB)</p>
                <label className="inline-block mt-2">
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs cursor-pointer" disabled={uploadingLogo} asChild>
                    <span>
                      <Upload className="size-3" />
                      {uploadingLogo ? 'جارِ الرفع...' : 'رفع صورة'}
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Profile Form */}
          <div className="p-6 rounded-xl border bg-card">
            <h2 className="font-semibold mb-5 flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              البيانات الأساسية
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Building2 className="size-3 text-muted-foreground" />
                  اسم العيادة *
                </Label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="مثال: عيادات دجلة الطبية"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Shield className="size-3 text-muted-foreground" />
                  التخصص الرئيسي *
                </Label>
                <select
                  value={specialty}
                  onChange={e => setSpecialty(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">اختر التخصص</option>
                  {SPECIALTIES.map(s => (<option key={s} value={s}>{s}</option>))}
                  <option value="متعدد التخصصات">متعدد التخصصات</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <MapPin className="size-3 text-muted-foreground" />
                  المدينة *
                </Label>
                <select
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">اختر المدينة</option>
                  {IRAQI_CITIES.map(c => (<option key={c} value={c}>{c}</option>))}
                </select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <MapPin className="size-3 text-muted-foreground" />
                  العنوان التفصيلي
                </Label>
                <Input
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="الحي / الشارع / أقرب نقطة دالة"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Phone className="size-3 text-muted-foreground" />
                  رقم الهاتف
                </Label>
                <Input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="07XX XXX XXXX"
                  dir="ltr"
                  className="text-left"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Mail className="size-3 text-muted-foreground" />
                  البريد الإلكتروني
                </Label>
                <Input
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="clinic@email.com"
                  dir="ltr"
                  className="text-left"
                  type="email"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <FileText className="size-3 text-muted-foreground" />
                  وصف العيادة
                </Label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="وصف قصير عن العيادة وخدماتها..."
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-y"
                  rows={4}
                />
              </div>
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t">
              <Button onClick={handleSaveProfile} disabled={saving} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                {saving ? 'جارِ الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </div>

          {/* Clinic ID Info */}
          <div className="p-4 rounded-xl border bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Globe className="size-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">رابط صفحة العيادة العامة</p>
                <p className="text-sm font-mono truncate mt-0.5" dir="ltr">
                  {window.location.origin}/clinic/{clinic.id}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs shrink-0"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/clinic/${clinic.id}`);
                  toast({ title: 'تم النسخ', description: 'تم نسخ رابط العيادة' });
                }}
              >
                نسخ
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Social & Location Section */}
      {activeSection === 'social' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {/* Social Media */}
          <div className="p-6 rounded-xl border bg-card">
            <h2 className="font-semibold mb-2 flex items-center gap-2">
              <MessageCircle className="size-4 text-primary" />
              حسابات التواصل الاجتماعي
            </h2>
            <p className="text-xs text-muted-foreground mb-5">أضف روابط حساباتك ليتمكن المرضى من التواصل معك مباشرة</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <MessageCircle className="size-3 text-green-600" />
                  رقم واتساب
                </Label>
                <Input
                  value={socialLinks.whatsapp}
                  onChange={e => setSocialLinks(s => ({ ...s, whatsapp: e.target.value }))}
                  placeholder="07XX XXX XXXX"
                  dir="ltr"
                  className="text-left"
                />
                <p className="text-[10px] text-muted-foreground">يُستخدم لإرسال رابط التواصل المباشر</p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Send className="size-3 text-blue-500" />
                  تلجرام (اسم المستخدم)
                </Label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">@</span>
                  <Input
                    value={socialLinks.telegram}
                    onChange={e => setSocialLinks(s => ({ ...s, telegram: e.target.value }))}
                    placeholder="username"
                    dir="ltr"
                    className="text-left flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Instagram className="size-3 text-pink-600" />
                  انستقرام (اسم المستخدم)
                </Label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">@</span>
                  <Input
                    value={socialLinks.instagram}
                    onChange={e => setSocialLinks(s => ({ ...s, instagram: e.target.value }))}
                    placeholder="username"
                    dir="ltr"
                    className="text-left flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Facebook className="size-3 text-blue-700" />
                  فيسبوك (اسم الصفحة)
                </Label>
                <Input
                  value={socialLinks.facebook}
                  onChange={e => setSocialLinks(s => ({ ...s, facebook: e.target.value }))}
                  placeholder="pagename"
                  dir="ltr"
                  className="text-left"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Globe className="size-3 text-muted-foreground" />
                  الموقع الإلكتروني
                </Label>
                <Input
                  value={socialLinks.website}
                  onChange={e => setSocialLinks(s => ({ ...s, website: e.target.value }))}
                  placeholder="https://example.com"
                  dir="ltr"
                  className="text-left"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Globe className="size-3 text-muted-foreground" />
                  تيك توك
                </Label>
                <Input
                  value={socialLinks.tiktok}
                  onChange={e => setSocialLinks(s => ({ ...s, tiktok: e.target.value }))}
                  placeholder="@username أو رابط القناة"
                  dir="ltr"
                  className="text-left"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="p-6 rounded-xl border bg-card">
            <h2 className="font-semibold mb-2 flex items-center gap-2">
              <MapPin className="size-4 text-primary" />
              الموقع الجغرافي
            </h2>
            <p className="text-xs text-muted-foreground mb-5">أدخل روابط الموقع ليتمكن المرضى من الوصول إليك بسهولة</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <MapPin className="size-3 text-red-500" />
                  رابط Google Maps
                </Label>
                <Input
                  value={socialLinks.googleMaps}
                  onChange={e => setSocialLinks(s => ({ ...s, googleMaps: e.target.value }))}
                  placeholder="https://maps.google.com/?q=..."
                  dir="ltr"
                  className="text-left"
                />
                <p className="text-[10px] text-muted-foreground">افتح Google Maps → ابحث عن موقعك → انسخ الرابط</p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Navigation className="size-3 text-cyan-600" />
                  رابط Waze
                </Label>
                <Input
                  value={socialLinks.waze}
                  onChange={e => setSocialLinks(s => ({ ...s, waze: e.target.value }))}
                  placeholder="https://waze.com/ul?ll=..."
                  dir="ltr"
                  className="text-left"
                />
                <p className="text-[10px] text-muted-foreground">افتح Waze → ابحث عن موقعك → شارك الرابط</p>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="p-5 rounded-xl border bg-muted/30">
            <h3 className="text-sm font-semibold mb-3">معاينة أيقونات التواصل</h3>
            <div className="flex flex-wrap gap-2">
              {socialLinks.whatsapp && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 text-xs">
                  <MessageCircle className="size-3.5" />
                  واتساب
                </div>
              )}
              {socialLinks.telegram && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs">
                  <Send className="size-3.5" />
                  تلجرام
                </div>
              )}
              {socialLinks.instagram && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-pink-50 dark:bg-pink-900/20 border border-pink-200 dark:border-pink-800 text-pink-700 dark:text-pink-300 text-xs">
                  <Instagram className="size-3.5" />
                  انستقرام
                </div>
              )}
              {socialLinks.facebook && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-xs">
                  <Facebook className="size-3.5" />
                  فيسبوك
                </div>
              )}
              {socialLinks.googleMaps && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                  <MapPin className="size-3.5" />
                  Google Maps
                </div>
              )}
              {socialLinks.waze && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 text-xs">
                  <Navigation className="size-3.5" />
                  Waze
                </div>
              )}
              {!socialLinks.whatsapp && !socialLinks.telegram && !socialLinks.instagram && !socialLinks.facebook && !socialLinks.googleMaps && !socialLinks.waze && (
                <p className="text-xs text-muted-foreground">لم تُضف أي حسابات بعد</p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSaveSocial} disabled={saving} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? 'جارِ الحفظ...' : 'حفظ بيانات التواصل'}
            </Button>
          </div>
        </div>
      )}

      {/* Working Hours Section */}
      {activeSection === 'hours' && (
        <div className="animate-in fade-in slide-in-from-bottom-2">
          <div className="p-6 rounded-xl border bg-card">
            <h2 className="font-semibold mb-2 flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              ساعات العمل
            </h2>
            <p className="text-xs text-muted-foreground mb-5">حدد أيام وساعات العمل لعيادتك. يُستخدم في صفحة الحجز وصفحة العيادة العامة.</p>

            <div className="space-y-3">
              {workingHours.map((hour, index) => {
                const dayInfo = DAYS.find(d => d.key === hour.day);
                return (
                  <div
                    key={hour.day}
                    className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
                      hour.isActive ? 'bg-card' : 'bg-muted/50 opacity-60'
                    }`}
                  >
                    {/* Day Toggle */}
                    <div className="flex items-center gap-3 w-32 shrink-0">
                      <Switch
                        checked={hour.isActive}
                        onCheckedChange={(checked) => updateWorkingHour(index, 'isActive', checked)}
                      />
                      <span className={`text-sm font-medium ${!hour.isActive ? 'text-muted-foreground' : ''}`}>
                        {dayInfo?.label}
                      </span>
                    </div>

                    {/* Time Range */}
                    {hour.isActive ? (
                      <div className="flex items-center gap-3 flex-1 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs text-muted-foreground whitespace-nowrap">من</Label>
                          <Input
                            type="time"
                            value={hour.startTime}
                            onChange={e => updateWorkingHour(index, 'startTime', e.target.value)}
                            className="w-32 text-center h-9 text-sm"
                            dir="ltr"
                          />
                        </div>
                        <span className="text-muted-foreground">—</span>
                        <div className="flex items-center gap-2">
                          <Label className="text-xs text-muted-foreground whitespace-nowrap">إلى</Label>
                          <Input
                            type="time"
                            value={hour.endTime}
                            onChange={e => updateWorkingHour(index, 'endTime', e.target.value)}
                            className="w-32 text-center h-9 text-sm"
                            dir="ltr"
                          />
                        </div>
                        <Badge variant="secondary" className="text-[10px] mr-auto">
                          {calculateHours(hour.startTime, hour.endTime)} ساعات
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">مغلق</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="mt-5 pt-4 border-t flex items-center justify-between flex-wrap gap-3">
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {workingHours.filter(h => h.isActive).length}
                </span>{' '}
                أيام عمل |{' '}
                <span className="font-medium text-foreground">
                  {workingHours.filter(h => h.isActive).reduce((acc, h) => acc + calculateHours(h.startTime, h.endTime), 0)}
                </span>{' '}
                ساعة أسبوعيًا
              </div>
              <Button onClick={handleSaveHours} disabled={saving} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                {saving ? 'جارِ الحفظ...' : 'حفظ ساعات العمل'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Section */}
      {activeSection === 'subscription' && (
        <div className="animate-in fade-in slide-in-from-bottom-2 space-y-5">
          <div className="p-6 rounded-xl border bg-card relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-l from-[#1E88E5] to-[#4CAF50]" />
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="size-5 text-yellow-500" />
                  <h2 className="font-bold text-lg">الخطة الحالية</h2>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className="bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-white px-3 py-1 text-sm capitalize">
                    {clinic.subscription_plan === 'trial' ? 'تجريبية' : clinic.subscription_plan}
                  </Badge>
                  <Badge variant="secondary" className={`text-xs gap-1 ${clinic.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                    <CheckCircle2 className="size-3" />
                    {clinic.is_active ? 'نشط' : 'متوقف'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">تاريخ بدء الاشتراك</p>
                <p className="text-sm font-semibold mt-1 tabular-nums">
                  {clinic.subscription_start ? new Date(clinic.subscription_start).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">تاريخ الانتهاء</p>
                <p className="text-sm font-semibold mt-1 tabular-nums">
                  {clinic.subscription_end ? new Date(clinic.subscription_end).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}
                </p>
              </div>
              {clinic.subscription_end && (
                <div className="p-3 rounded-lg bg-muted/50 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">الأيام المتبقية</p>
                  <p className="text-sm font-semibold mt-1 tabular-nums">
                    {Math.max(0, Math.ceil((new Date(clinic.subscription_end).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))} يوم
                  </p>
                </div>
              )}
            </div>

            {clinic.subscription_plan === 'trial' && (
              <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <AlertCircle className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">باقة تجريبية</p>
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                      أنت حاليًا على الباقة التجريبية المجانية. بعد انتهاء الفترة سيتم تجميد العيادة — تواصل مع الإدارة للترقية.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Features */}
          <div className="p-6 rounded-xl border bg-card">
            <h3 className="font-semibold mb-4">مميزات الباقة الحالية</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                'صفحة عيادة مستقلة',
                'نظام حجز مواعيد أونلاين',
                'إدارة أطباء وخدمات',
                'شاشة طابور لحظية',
                'تأكيد حجز بكود OTP',
                'إيصال إلكتروني + QR',
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="size-3.5 text-green-500 shrink-0" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function calculateHours(start: string, end: string): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const diff = (eh * 60 + em) - (sh * 60 + sm);
  return Math.max(0, Math.round(diff / 60 * 10) / 10);
}
