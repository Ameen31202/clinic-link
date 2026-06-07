import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Plus, Trash2, X, Save, Edit3, Loader2,
  Stethoscope, Search
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbService } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

const SERVICE_TYPES: Record<string, { label: string; color: string }> = {
  consultation: { label: 'استشارة', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  followup: { label: 'مراجعة', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  lab: { label: 'مختبر', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  xray: { label: 'أشعة', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
  procedure: { label: 'إجراء', color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300' },
};

export default function ServicesList() {
  const { toast } = useToast();
  const [services, setServices] = useState<DbService[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Add form
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('consultation');
  const [newDescription, setNewDescription] = useState('');
  const [newPriceRange, setNewPriceRange] = useState('');
  const [newDuration, setNewDuration] = useState('30');

  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('consultation');
  const [editDescription, setEditDescription] = useState('');
  const [editPriceRange, setEditPriceRange] = useState('');
  const [editDuration, setEditDuration] = useState('30');

  const clinicId = clinicService.getActiveClinicId();

  const loadServices = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    const data = await clinicService.getServices(clinicId);
    setServices(data);
    setLoading(false);
  }, [clinicId]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filteredServices = useMemo(() => {
    if (!searchQuery) return services;
    return services.filter(s =>
      s.name.includes(searchQuery) || s.description.includes(searchQuery)
    );
  }, [services, searchQuery]);

  const handleAdd = async () => {
    if (!newName.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'اسم الخدمة مطلوب' });
      return;
    }
    if (!clinicId) return;

    setSaving(true);
    try {
      const svc = await clinicService.addService({
        clinic_id: clinicId,
        name: newName.trim(),
        type: newType,
        description: newDescription.trim(),
        price_range: newPriceRange.trim(),
        duration: parseInt(newDuration) || 30,
        is_active: true,
        icon: 'Stethoscope',
      });
      setServices(prev => [svc, ...prev]);
      toast({ title: 'تم الإضافة', description: `تم إضافة خدمة "${newName}"` });
      setNewName('');
      setNewType('consultation');
      setNewDescription('');
      setNewPriceRange('');
      setNewDuration('30');
      setShowAddForm(false);
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (svc: DbService) => {
    setEditingServiceId(svc.id);
    setEditName(svc.name || '');
    setEditType(svc.type || 'consultation');
    setEditDescription(svc.description || '');
    setEditPriceRange(svc.price_range || '');
    setEditDuration(String(svc.duration || svc.duration_minutes || 30));
  };

  const cancelEdit = () => {
    setEditingServiceId(null);
    setEditName('');
    setEditType('consultation');
    setEditDescription('');
    setEditPriceRange('');
    setEditDuration('30');
  };

  const handleEditSave = async () => {
    if (!editingServiceId) return;
    if (!editName.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'اسم الخدمة مطلوب' });
      return;
    }
    setSaving(true);
    try {
      const updated = await clinicService.updateService(editingServiceId, {
        name: editName.trim(),
        type: editType,
        description: editDescription.trim(),
        price_range: editPriceRange.trim(),
        duration: parseInt(editDuration) || 30,
        duration_minutes: parseInt(editDuration) || 30,
      });
      setServices(prev => prev.map(s => s.id === editingServiceId ? updated : s));
      toast({ title: 'تم التعديل', description: `تم تحديث خدمة "${updated.name}"` });
      cancelEdit();
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err, 'فشل تعديل الخدمة') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const svc = services.find(s => s.id === id);
    try {
      await clinicService.deleteService(id);
      setServices(prev => prev.filter(s => s.id !== id));
      toast({ title: 'تم الحذف', description: `تم حذف "${svc?.name}"` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
  };

  const handleToggleActive = async (id: string) => {
    const svc = services.find(s => s.id === id);
    if (!svc) return;
    try {
      await clinicService.updateService(id, { is_active: !svc.is_active });
      setServices(prev => prev.map(s => s.id === id ? { ...s, is_active: !s.is_active } : s));
      toast({ title: svc.is_active ? 'تم التعطيل' : 'تم التفعيل', description: `${svc.name}` });
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'خطأ', description: getErrorMessage(err) });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل الخدمات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">الخدمات</h1>
          <p className="text-sm text-muted-foreground">إدارة خدمات العيادة — إضافة، تعديل، تعطيل</p>
        </div>
        <Button onClick={() => setShowAddForm(true)} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
          <Plus className="size-4" /> إضافة خدمة
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input placeholder="بحث بالاسم أو الوصف..." className="pr-10" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="p-5 rounded-xl border bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">إضافة خدمة جديدة</h3>
            <Button variant="ghost" size="icon" className="size-7" onClick={() => setShowAddForm(false)}>
              <X className="size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">اسم الخدمة *</Label>
              <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="مثل: كشف طبي شامل" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">النوع</Label>
              <select value={newType} onChange={e => setNewType(e.target.value)} className="w-full h-9 rounded-md border bg-background px-3 text-sm">
                {Object.entries(SERVICE_TYPES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">نطاق السعر</Label>
              <Input value={newPriceRange} onChange={e => setNewPriceRange(e.target.value)} placeholder="25,000 - 50,000 د.ع" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">المدة (دقيقة)</Label>
              <Input type="number" value={newDuration} onChange={e => setNewDuration(e.target.value)} placeholder="30" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">الوصف</Label>
              <Textarea value={newDescription} onChange={e => setNewDescription(e.target.value)} placeholder="وصف مختصر للخدمة..." rows={2} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={handleAdd} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}إضافة
            </Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>إلغاء</Button>
          </div>
        </div>
      )}

      {/* Services Grid */}
      {services.length === 0 ? (
        <div className="text-center py-16 rounded-xl border bg-card">
          <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Stethoscope className="size-7 text-primary" />
          </div>
          <h3 className="font-semibold text-lg">لا توجد خدمات بعد</h3>
          <p className="text-sm text-muted-foreground mt-2">أضف خدمات العيادة ليتمكن المرضى من حجزها</p>
          <Button className="mt-4 gap-1.5" onClick={() => setShowAddForm(true)}>
            <Plus className="size-4" />إضافة خدمة
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map(svc => {
            const isEditing = editingServiceId === svc.id;
            return (
            <div key={svc.id} className={`rounded-xl border bg-card p-5 transition-all ${!svc.is_active ? 'opacity-60' : 'hover:shadow-md'}`}>
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">تعديل الخدمة</h3>
                    <Button variant="ghost" size="icon" className="size-7" onClick={cancelEdit}><X className="size-4" /></Button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-1"><Label className="text-xs">اسم الخدمة</Label><Input value={editName} onChange={e => setEditName(e.target.value)} /></div>
                    <div className="space-y-1"><Label className="text-xs">النوع</Label><select value={editType} onChange={e => setEditType(e.target.value)} className="w-full h-9 rounded-md border bg-background px-3 text-sm">{Object.entries(SERVICE_TYPES).map(([key, val]) => <option key={key} value={key}>{val.label}</option>)}</select></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1"><Label className="text-xs">السعر</Label><Input value={editPriceRange} onChange={e => setEditPriceRange(e.target.value)} placeholder="25,000 د.ع" /></div>
                      <div className="space-y-1"><Label className="text-xs">المدة</Label><Input type="number" value={editDuration} onChange={e => setEditDuration(e.target.value)} /></div>
                    </div>
                    <div className="space-y-1"><Label className="text-xs">الوصف</Label><Textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} rows={2} /></div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleEditSave} disabled={saving} className="gap-1 text-xs flex-1">{saving ? <Loader2 className="size-3 animate-spin" /> : <Save className="size-3" />} حفظ التعديل</Button>
                    <Button size="sm" variant="outline" onClick={cancelEdit} className="text-xs">إلغاء</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{svc.name}</h3>
                      <Badge variant="secondary" className={`text-[10px] mt-1 ${SERVICE_TYPES[svc.type]?.color || ''}`}>{SERVICE_TYPES[svc.type]?.label || svc.type}</Badge>
                    </div>
                    <Badge variant="outline" className={`text-[10px] shrink-0 ${svc.is_active ? 'text-green-600 border-green-200' : 'text-red-600 border-red-200'}`}>{svc.is_active ? 'نشطة' : 'معطّلة'}</Badge>
                  </div>
                  {svc.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{svc.description}</p>}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t">
                    <span className="text-sm font-semibold text-primary">{svc.price_range || '-'}</span>
                    <span className="text-xs text-muted-foreground">{svc.duration} دقيقة</span>
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                    <Button variant="outline" size="sm" className="text-xs gap-1" onClick={() => startEdit(svc)}><Edit3 className="size-3" /> تعديل</Button>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => handleToggleActive(svc.id)}>{svc.is_active ? 'تعطيل' : 'تفعيل'}</Button>
                    <Button variant="ghost" size="icon" className="size-8 text-destructive hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => handleDelete(svc.id)}><Trash2 className="size-3.5" /></Button>
                  </div>
                </>
              )}
            </div>
          );})}
        </div>
      )}
    </div>
  );
}
