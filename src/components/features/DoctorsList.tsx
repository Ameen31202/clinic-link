import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star, Plus, Trash2, Snowflake, Play, Clock, X, Save, UserPlus,
  Award, Filter, Search, GraduationCap, Tag, ChevronDown, ExternalLink, Loader2, Edit3
} from 'lucide-react';
import { SUB_SPECIALTIES } from '@/constants/mockData';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useCustomSpecialties } from '@/hooks/useCustomSpecialties';
import { clinicService, type DbDoctor } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

const DAYS_AR: Record<string, string> = {
  sunday: 'الأحد',
  monday: 'الاثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
  saturday: 'السبت',
};

const ALL_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

interface ScheduleSlot {
  day: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export default function DoctorsList() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DbDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<string | null>(null);
  const [expandedDoctor, setExpandedDoctor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { allSpecialties, addSpecialty, customSpecialties } = useCustomSpecialties();
  const [showAddSpecialtyInFilter, setShowAddSpecialtyInFilter] = useState(false);
  const [newFilterSpecialty, setNewFilterSpecialty] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedSubSpecialty, setSelectedSubSpecialty] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Add doctor form state
  const [newName, setNewName] = useState('');
  const [newSpecialty, setNewSpecialty] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newAvatar, setNewAvatar] = useState('');
  const [newSubSpecialties, setNewSubSpecialties] = useState('');
  const [newCertifications, setNewCertifications] = useState('');

  // Edit doctor form state
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editStatus, setEditStatus] = useState('available');
  const [editSubSpecialties, setEditSubSpecialties] = useState('');
  const [editCertifications, setEditCertifications] = useState('');

  const clinicId = clinicService.getActiveClinicId();

  const loadDoctors = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    const data = await clinicService.getDoctors(clinicId);
    setDoctors(data);
    setLoading(false);
  }, [clinicId]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const availableSubSpecialties = useMemo(() => {
    if (selectedSpecialty) {
      return SUB_SPECIALTIES[selectedSpecialty] || [];
    }
    const allSubs = new Set<string>();
    doctors.forEach(d => d.sub_specialties?.forEach(s => allSubs.add(s)));
    return Array.from(allSubs);
  }, [selectedSpecialty, doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter(doc => {
      const matchesSearch = !searchQuery ||
        doc.name.includes(searchQuery) ||
        doc.specialty.includes(searchQuery) ||
        doc.sub_specialties?.some(s => s.includes(searchQuery)) ||
        doc.certifications?.some(c => c.includes(searchQuery));

      const matchesSpecialty = !selectedSpecialty || doc.specialty === selectedSpecialty;
      const matchesSubSpecialty = !selectedSubSpecialty ||
        doc.sub_specialties?.includes(selectedSubSpecialty);

      return matchesSearch && matchesSpecialty && matchesSubSpecialty;
    });
  }, [doctors, searchQuery, selectedSpecialty, selectedSubSpecialty]);

  const activeFiltersCount = [selectedSpecialty, selectedSubSpecialty].filter(Boolean).length;

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSpecialty('');
    setSelectedSubSpecialty('');
  };

  const handleAddDoctor = async () => {
    if (!newName || !newSpecialty) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الاسم والتخصص مطلوبان' });
      return;
    }
    if (!clinicId) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'لم يتم اختيار عيادة' });
      return;
    }

    setSaving(true);
    try {
      const defaultSchedule = ALL_DAYS.map(day => ({
        day,
        startTime: '09:00',
        endTime: '17:00',
        isActive: day !== 'friday' && day !== 'saturday',
      }));

      const newDoctor = await clinicService.addDoctor({
        clinic_id: clinicId,
        name: newName,
        specialty: newSpecialty,
        sub_specialties: newSubSpecialties ? newSubSpecialties.split(',').map(s => s.trim()).filter(Boolean) : [],
        certifications: newCertifications ? newCertifications.split(',').map(s => s.trim()).filter(Boolean) : [],
        bio: newBio || '',
        avatar_url: newAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(newName)}&background=1E88E5&color=fff&size=200`,
        rating_avg: 0,
        rating_count: 0,
        status: 'available',
        services: [],
        schedule: defaultSchedule,
      });

      setDoctors(prev => [newDoctor, ...prev]);
      setShowAddForm(false);
      setNewName('');
      setNewSpecialty('');
      setNewBio('');
      setNewAvatar('');
      setNewSubSpecialties('');
      setNewCertifications('');
      toast({ title: 'تم الإضافة', description: `تم إضافة ${newName} بنجاح` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل إضافة الطبيب') });
    } finally {
      setSaving(false);
    }
  };

  const startEditDoctor = (doctor: DbDoctor) => {
    setEditingDoctorId(doctor.id);
    setEditName(doctor.name || '');
    setEditSpecialty(doctor.specialty || '');
    setEditBio(doctor.bio || '');
    setEditAvatar(doctor.avatar_url || '');
    setEditRoom(doctor.room_number || '');
    setEditStatus(doctor.status || 'available');
    setEditSubSpecialties((doctor.sub_specialties || []).join(', '));
    setEditCertifications((doctor.certifications || []).join(', '));
  };

  const cancelEditDoctor = () => {
    setEditingDoctorId(null);
    setEditName('');
    setEditSpecialty('');
    setEditBio('');
    setEditAvatar('');
    setEditRoom('');
    setEditStatus('available');
    setEditSubSpecialties('');
    setEditCertifications('');
  };

  const handleSaveDoctor = async () => {
    if (!editingDoctorId) return;
    if (!editName.trim() || !editSpecialty.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'اسم الطبيب والتخصص مطلوبان' });
      return;
    }
    setSaving(true);
    try {
      const updated = await clinicService.updateDoctor(editingDoctorId, {
        name: editName.trim(),
        specialty: editSpecialty.trim(),
        bio: editBio.trim(),
        avatar_url: editAvatar.trim() || null,
        room_number: editRoom.trim() || null,
        status: editStatus,
        sub_specialties: editSubSpecialties.split(',').map(s => s.trim()).filter(Boolean),
        certifications: editCertifications.split(',').map(s => s.trim()).filter(Boolean),
      });
      setDoctors(prev => prev.map(d => d.id === editingDoctorId ? updated : d));
      toast({ title: 'تم التعديل', description: `تم تحديث بيانات ${updated.name}` });
      cancelEditDoctor();
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل تعديل الطبيب') });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    const doctor = doctors.find(d => d.id === id);
    try {
      await clinicService.deleteDoctor(id);
      setDoctors(prev => prev.filter(d => d.id !== id));
      toast({ title: 'تم الحذف', description: `تم حذف ${doctor?.name}` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
  };

  const handleToggleFreeze = async (id: string) => {
    const doc = doctors.find(d => d.id === id);
    if (!doc) return;
    const isFrozen = doc.status === 'frozen';
    const newStatus = isFrozen ? 'available' : 'frozen';

    try {
      await clinicService.updateDoctor(id, { status: newStatus });
      setDoctors(prev => prev.map(d => d.id === id ? { ...d, status: newStatus } : d));
      toast({
        title: isFrozen ? 'تم التفعيل' : 'تم التجميد',
        description: `${doc.name} ${isFrozen ? 'أصبح متاحًا الآن' : 'تم تجميد حسابه'}`,
      });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
  };

  const handleUpdateSchedule = async (doctorId: string, schedule: ScheduleSlot[]) => {
    try {
      await clinicService.updateDoctor(doctorId, { schedule });
      setDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, schedule } : d));
      toast({ title: 'تم الحفظ', description: 'تم تحديث الجدول الزمني بنجاح' });
      setEditingSchedule(null);
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل الأطباء...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">الأطباء</h1>
          <p className="text-sm text-muted-foreground">إدارة فريقك الطبي — إضافة، تجميد، حذف، وتعديل الأوقات</p>
        </div>
        <Button onClick={() => setShowAddForm(true)} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
          <UserPlus className="size-4" /> إضافة طبيب
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم، التخصص، أو الشهادات..."
              className="pr-10"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-2">
            <Filter className="size-4" />
            فلاتر
            {activeFiltersCount > 0 && (
              <Badge className="size-5 p-0 flex items-center justify-center text-[10px] bg-primary text-white">{activeFiltersCount}</Badge>
            )}
            <ChevronDown className={`size-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </Button>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 text-xs text-muted-foreground">
              <X className="size-3" />مسح
            </Button>
          )}
          <span className="text-sm text-muted-foreground">{filteredDoctors.length} طبيب</span>
        </div>

        {showFilters && (
          <div className="p-4 rounded-xl border bg-card animate-in fade-in slide-in-from-top-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Tag className="size-3" />التخصص الرئيسي
                </label>
                <select
                  value={selectedSpecialty}
                  onChange={e => {
                    if (e.target.value === '__add_new__') {
                      setShowAddSpecialtyInFilter(true);
                    } else {
                      setSelectedSpecialty(e.target.value);
                      setSelectedSubSpecialty('');
                    }
                  }}
                  className="w-full h-10 rounded-xl border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">جميع التخصصات</option>
                  {allSpecialties.map(s => (
                    <option key={s} value={s}>{s}{customSpecialties.includes(s) ? ' ✦' : ''}</option>
                  ))}
                  <option value="__add_new__">＋ إضافة تخصص جديد...</option>
                </select>
                {showAddSpecialtyInFilter && (
                  <div className="flex items-center gap-2 mt-2 animate-in fade-in slide-in-from-top-1">
                    <Input
                      placeholder="اسم التخصص الجديد..."
                      value={newFilterSpecialty}
                      onChange={e => setNewFilterSpecialty(e.target.value)}
                      className="h-9 text-sm flex-1"
                      onKeyDown={e => {
                        if (e.key === 'Enter' && newFilterSpecialty.trim()) {
                          const added = addSpecialty(newFilterSpecialty.trim());
                          if (added) {
                            toast({ title: 'تمت الإضافة', description: `تم إضافة "${newFilterSpecialty.trim()}"` });
                            setSelectedSpecialty(newFilterSpecialty.trim());
                          }
                          setNewFilterSpecialty('');
                          setShowAddSpecialtyInFilter(false);
                        }
                      }}
                      autoFocus
                    />
                    <Button size="sm" className="h-9 gap-1 text-xs" onClick={() => {
                      if (newFilterSpecialty.trim()) {
                        addSpecialty(newFilterSpecialty.trim());
                        setSelectedSpecialty(newFilterSpecialty.trim());
                        setNewFilterSpecialty('');
                        setShowAddSpecialtyInFilter(false);
                      }
                    }}>
                      <Plus className="size-3" />إضافة
                    </Button>
                    <Button size="sm" variant="ghost" className="h-9 text-xs" onClick={() => { setShowAddSpecialtyInFilter(false); setNewFilterSpecialty(''); }}>
                      إلغاء
                    </Button>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <GraduationCap className="size-3" />التخصص الفرعي
                </label>
                <select
                  value={selectedSubSpecialty}
                  onChange={e => setSelectedSubSpecialty(e.target.value)}
                  className="w-full h-10 rounded-xl border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">جميع التخصصات الفرعية</option>
                  {availableSubSpecialties.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Doctor Form */}
      {showAddForm && (
        <div className="p-5 rounded-xl border bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">إضافة طبيب جديد</h3>
            <Button variant="ghost" size="icon" className="size-7" onClick={() => setShowAddForm(false)}>
              <X className="size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">الاسم الكامل *</Label>
              <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="د. أحمد ..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">التخصص *</Label>
              <select
                value={newSpecialty}
                onChange={e => setNewSpecialty(e.target.value)}
                className="w-full h-9 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">اختر التخصص</option>
                {allSpecialties.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">التخصصات الفرعية (مفصولة بفاصلة)</Label>
              <Input value={newSubSpecialties} onChange={e => setNewSubSpecialties(e.target.value)} placeholder="مثل: ليزر، فيلر، بوتوكس" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">الشهادات والمؤهلات (مفصولة بفاصلة)</Label>
              <Input value={newCertifications} onChange={e => setNewCertifications(e.target.value)} placeholder="مثل: البورد العراقي، الزمالة البريطانية" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">النبذة التعريفية</Label>
              <Textarea value={newBio} onChange={e => setNewBio(e.target.value)} placeholder="أضف نبذة مختصرة عن الطبيب..." rows={2} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">رابط صورة الطبيب (اختياري)</Label>
              <Input value={newAvatar} onChange={e => setNewAvatar(e.target.value)} placeholder="https://..." dir="ltr" />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={handleAddDoctor} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              إضافة
            </Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>إلغاء</Button>
          </div>
        </div>
      )}

      {/* Doctors Grid */}
      {doctors.length === 0 && !loading ? (
        <div className="text-center py-16 rounded-xl border bg-card">
          <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <UserPlus className="size-7 text-primary" />
          </div>
          <h3 className="font-semibold text-lg">لا يوجد أطباء بعد</h3>
          <p className="text-sm text-muted-foreground mt-2">أضف أول طبيب لعيادتك لبدء استقبال الحجوزات</p>
          <Button className="mt-4 gap-1.5" onClick={() => setShowAddForm(true)}>
            <Plus className="size-4" />إضافة طبيب
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDoctors.map(doctor => (
            <div key={doctor.id} className={`rounded-xl border bg-card transition-all ${doctor.status === 'frozen' ? 'opacity-60 border-blue-200 dark:border-blue-800' : 'hover:shadow-md'}`}>
              <div className="p-5">
                <div className="flex gap-4">
                  <img src={doctor.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=1E88E5&color=fff&size=200`} alt={doctor.name} className="size-16 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{doctor.name}</h3>
                    <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] px-1.5 py-0 mt-1 ${
                        doctor.status === 'available' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                        doctor.status === 'frozen' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                      }`}
                    >
                      {doctor.status === 'available' ? 'متاح' : doctor.status === 'frozen' ? 'مجمّد' : 'مشغول'}
                    </Badge>
                  </div>
                </div>

                {doctor.sub_specialties && doctor.sub_specialties.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {doctor.sub_specialties.map(sub => (
                      <Badge key={sub} variant="outline" className="text-[10px] px-2 py-0.5 gap-1 bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/20 dark:border-purple-700 dark:text-purple-300">
                        <GraduationCap className="size-2.5" />{sub}
                      </Badge>
                    ))}
                  </div>
                )}

                {doctor.bio && <p className="text-xs text-muted-foreground mt-3 line-clamp-2">{doctor.bio}</p>}

                <div className="flex items-center justify-between mt-4 pt-3 border-t">
                  <div className="flex items-center gap-1">
                    <Star className="size-3.5 text-yellow-500 fill-yellow-500" />
                    <span className="text-sm font-medium tabular-nums">{doctor.rating_avg}</span>
                    <span className="text-xs text-muted-foreground">({doctor.rating_count})</span>
                  </div>
                </div>

                {editingDoctorId === doctor.id && (
                  <div className="mt-3 pt-3 border-t space-y-3 animate-in fade-in slide-in-from-top-1">
                    <h4 className="text-xs font-semibold text-muted-foreground">تعديل بيانات الطبيب</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1"><Label className="text-xs">الاسم</Label><Input value={editName} onChange={e => setEditName(e.target.value)} /></div>
                      <div className="space-y-1"><Label className="text-xs">التخصص</Label><Input value={editSpecialty} onChange={e => setEditSpecialty(e.target.value)} /></div>
                      <div className="space-y-1"><Label className="text-xs">رقم الغرفة</Label><Input value={editRoom} onChange={e => setEditRoom(e.target.value)} /></div>
                      <div className="space-y-1"><Label className="text-xs">الحالة</Label><select value={editStatus} onChange={e => setEditStatus(e.target.value)} className="w-full h-9 rounded-md border bg-background px-3 text-sm"><option value="available">متاح</option><option value="busy">مشغول</option><option value="offline">غير متصل</option><option value="frozen">مجمّد</option></select></div>
                      <div className="space-y-1 sm:col-span-2"><Label className="text-xs">التخصصات الفرعية</Label><Input value={editSubSpecialties} onChange={e => setEditSubSpecialties(e.target.value)} placeholder="مناظير، جهاز هضمي" /></div>
                      <div className="space-y-1 sm:col-span-2"><Label className="text-xs">المؤهلات</Label><Input value={editCertifications} onChange={e => setEditCertifications(e.target.value)} placeholder="البورد العراقي، زمالة..." /></div>
                      <div className="space-y-1 sm:col-span-2"><Label className="text-xs">رابط الصورة</Label><Input value={editAvatar} onChange={e => setEditAvatar(e.target.value)} dir="ltr" placeholder="https://..." /></div>
                      <div className="space-y-1 sm:col-span-2"><Label className="text-xs">النبذة</Label><Textarea value={editBio} onChange={e => setEditBio(e.target.value)} rows={2} /></div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveDoctor} disabled={saving} className="gap-1 text-xs">{saving ? <Loader2 className="size-3 animate-spin" /> : <Save className="size-3" />} حفظ التعديل</Button>
                      <Button size="sm" variant="outline" className="text-xs" onClick={cancelEditDoctor}>إلغاء</Button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => startEditDoctor(doctor)}>
                    <Edit3 className="size-3" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => navigate(`/doctor/${doctor.id}`)} title="عرض البروفايل">
                    <ExternalLink className="size-3" />
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs flex-1" onClick={() => setEditingSchedule(editingSchedule === doctor.id ? null : doctor.id)}>
                    <Clock className="size-3" /> الأوقات
                  </Button>
                  {doctor.certifications && doctor.certifications.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-xs flex-1 text-purple-600 hover:text-purple-700 border-purple-200 hover:border-purple-300 dark:border-purple-800" onClick={() => setExpandedDoctor(expandedDoctor === doctor.id ? null : doctor.id)}>
                      <Award className="size-3" /> المؤهلات
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className={`gap-1 text-xs ${doctor.status === 'frozen' ? 'text-green-600' : 'text-blue-600'}`} onClick={() => handleToggleFreeze(doctor.id)}>
                    {doctor.status === 'frozen' ? <Play className="size-3" /> : <Snowflake className="size-3" />}
                    {doctor.status === 'frozen' ? 'تفعيل' : 'تجميد'}
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8 text-destructive hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => handleDeleteDoctor(doctor.id)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                {expandedDoctor === doctor.id && doctor.certifications && doctor.certifications.length > 0 && (
                  <div className="mt-3 pt-3 border-t space-y-2.5 animate-in fade-in slide-in-from-top-1">
                    <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Award className="size-3.5 text-purple-500" />الشهادات والمؤهلات
                    </h4>
                    <div className="space-y-1.5">
                      {doctor.certifications.map((cert, idx) => (
                        <div key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-gradient-to-l from-purple-50 to-transparent dark:from-purple-900/10 border border-purple-100 dark:border-purple-800/30">
                          <div className="size-5 rounded-full bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center shrink-0 mt-0.5">
                            <GraduationCap className="size-3 text-purple-600 dark:text-purple-400" />
                          </div>
                          <span className="text-xs leading-relaxed">{cert}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {editingSchedule === doctor.id && (
                  <ScheduleEditor
                    schedule={(doctor.schedule as unknown as ScheduleSlot[]) || []}
                    onSave={(schedule) => handleUpdateSchedule(doctor.id, schedule)}
                    onCancel={() => setEditingSchedule(null)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredDoctors.length === 0 && doctors.length > 0 && (
        <div className="text-center py-16 rounded-xl border bg-card">
          <Search className="size-10 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="font-semibold text-lg">لا يوجد أطباء مطابقون</h3>
          <p className="text-sm text-muted-foreground mt-2">جرّب تغيير معايير البحث</p>
          <Button variant="outline" className="mt-4" onClick={clearFilters}>مسح الفلاتر</Button>
        </div>
      )}
    </div>
  );
}

function ScheduleEditor({ schedule, onSave, onCancel }: { schedule: ScheduleSlot[]; onSave: (s: ScheduleSlot[]) => void; onCancel: () => void; }) {
  const [localSchedule, setLocalSchedule] = useState<ScheduleSlot[]>(() => {
    if (schedule.length > 0) return [...schedule];
    return ALL_DAYS.map(day => ({ day, startTime: '09:00', endTime: '17:00', isActive: day !== 'friday' }));
  });

  const toggleDay = (day: string) => {
    setLocalSchedule(prev => prev.map(s => s.day === day ? { ...s, isActive: !s.isActive } : s));
  };

  const updateTime = (day: string, field: 'startTime' | 'endTime', value: string) => {
    setLocalSchedule(prev => prev.map(s => s.day === day ? { ...s, [field]: value } : s));
  };

  return (
    <div className="mt-3 pt-3 border-t space-y-3 animate-in fade-in slide-in-from-top-1">
      <h4 className="text-xs font-semibold text-muted-foreground">جدول الأوقات المتاحة</h4>
      <div className="space-y-2">
        {localSchedule.map(slot => (
          <div key={slot.day} className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${slot.isActive ? 'bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-800' : 'bg-muted/30'}`}>
            <button onClick={() => toggleDay(slot.day)} className={`size-5 rounded border flex items-center justify-center shrink-0 transition-colors ${slot.isActive ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}>
              {slot.isActive && <span className="text-[10px]">✓</span>}
            </button>
            <span className={`text-xs w-14 shrink-0 font-medium ${!slot.isActive && 'text-muted-foreground'}`}>{DAYS_AR[slot.day]}</span>
            {slot.isActive && (
              <div className="flex items-center gap-1.5 flex-1">
                <input type="time" value={slot.startTime} onChange={e => updateTime(slot.day, 'startTime', e.target.value)} className="h-7 px-1.5 rounded border text-[11px] bg-background tabular-nums" />
                <span className="text-[10px] text-muted-foreground">إلى</span>
                <input type="time" value={slot.endTime} onChange={e => updateTime(slot.day, 'endTime', e.target.value)} className="h-7 px-1.5 rounded border text-[11px] bg-background tabular-nums" />
              </div>
            )}
            {!slot.isActive && <span className="text-[10px] text-muted-foreground">إجازة</span>}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="gap-1 text-xs" onClick={() => onSave(localSchedule)}>
          <Save className="size-3" /> حفظ الجدول
        </Button>
        <Button size="sm" variant="ghost" className="text-xs" onClick={onCancel}>إلغاء</Button>
      </div>
    </div>
  );
}
