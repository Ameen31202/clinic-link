import { useState, useEffect } from 'react';
import {
  X, Save, Loader2, ClipboardList, Stethoscope, CalendarDays,
  Clock, FileText, Pill, Lightbulb, Target, CreditCard,
  ChevronDown, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbSession, type DbDoctor, type SessionTemplate } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

interface SessionFormProps {
  session: DbSession | null;
  doctors: DbDoctor[];
  onClose: () => void;
  onSave: () => void;
}

export default function SessionForm({ session, doctors, onClose, onSave }: SessionFormProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState<SessionTemplate[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [patients, setPatients] = useState<{ id: string; full_name: string; phone: string | null }[]>([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientSearch, setShowPatientSearch] = useState(!session);

  const [form, setForm] = useState({
    patient_id: session?.patient_id || '',
    doctor_id: session?.doctor_id || '',
    session_date: session?.session_date ? new Date(session.session_date).toISOString().slice(0, 16) : '',
    session_type: session?.session_type || 'كشف',
    duration_minutes: session?.duration_minutes || 30,
    status: session?.status || 'scheduled',
    chief_complaint: session?.chief_complaint || '',
    clinical_notes: session?.clinical_notes || '',
    diagnosis: session?.diagnosis || '',
    procedures_performed: session?.procedures_performed || '',
    medications: session?.medications || '',
    recommendations: session?.recommendations || '',
    treatment_plan: session?.treatment_plan || '',
    sessions_required: session?.sessions_required || '',
    sessions_completed: session?.sessions_completed || '',
    next_visit_date: session?.next_visit_date ? new Date(session.next_visit_date).toISOString().slice(0, 16) : '',
    follow_up_notes: session?.follow_up_notes || '',
    cost: session?.cost || '',
    amount_paid: session?.amount_paid || '',
    payment_method: session?.payment_method || 'cash',
    doctor_signature: session?.doctor_signature || '',
  });

  const clinicId = clinicService.getActiveClinicId();

  useEffect(() => {
    if (!clinicId) return;
    clinicService.getSessionTemplates(clinicId).then(setTemplates).catch(() => {});
  }, [clinicId]);

  useEffect(() => {
    if (!clinicId || !patientSearch.trim() || patientSearch.length < 2) {
      setPatients([]);
      return;
    }
    const timer = setTimeout(() => {
      clinicService.searchPatientsForSessions(clinicId, patientSearch).then(setPatients).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [patientSearch, clinicId]);

  const applyTemplate = (template: SessionTemplate) => {
    setForm(prev => ({
      ...prev,
      session_type: template.session_type || prev.session_type,
      diagnosis: template.diagnosis || prev.diagnosis,
      procedures_performed: template.procedures_performed || prev.procedures_performed,
      medications: template.medications || prev.medications,
      recommendations: template.recommendations || prev.recommendations,
    }));
    setShowTemplates(false);
    toast({ title: 'تم التطبيق', description: `تم تطبيق قالب: ${template.name}` });
  };

  const handleSubmit = async () => {
    if (!form.patient_id) {
      toast({ title: 'خطأ', description: 'اختر المريض أولاً', variant: 'destructive' });
      return;
    }
    if (!form.session_date) {
      toast({ title: 'خطأ', description: 'حدد تاريخ الجلسة', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        clinic_id: clinicId!,
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        sessions_required: form.sessions_required ? Number(form.sessions_required) : null,
        sessions_completed: form.sessions_completed ? Number(form.sessions_completed) : null,
        cost: form.cost ? Number(form.cost) : null,
        amount_paid: form.amount_paid ? Number(form.amount_paid) : null,
      };

      if (session) {
        await clinicService.updateSession(session.id, payload);
        toast({ title: 'تم التحديث', description: 'تم تحديث الجلسة بنجاح' });
      } else {
        await clinicService.createSession(payload as any);
        toast({ title: 'تم الإنشاء', description: 'تم إنشاء الجلسة بنجاح' });
      }
      onSave();
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card border rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-card border-b p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ClipboardList className="size-5 text-primary" />
            {session ? 'تعديل الجلسة' : 'جلسة جديدة'}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="size-5" /></Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Patient Selection */}
          {showPatientSearch && (
            <div className="space-y-2">
              <Label>اختيار المريض *</Label>
              <div className="relative">
                <Input
                  placeholder="ابحث باسم المريض..."
                  value={patientSearch}
                  onChange={e => setPatientSearch(e.target.value)}
                />
                {patients.length > 0 && (
                  <div className="absolute z-20 bg-card border rounded-lg shadow-lg mt-1 w-full max-h-48 overflow-y-auto">
                    {patients.map(p => (
                      <button
                        key={p.id}
                        className="w-full text-right px-4 py-2 text-sm hover:bg-muted flex items-center justify-between"
                        onClick={() => { updateField('patient_id', p.id); setPatientSearch(p.full_name); setPatients([]); setShowPatientSearch(false); }}
                      >
                        <span>{p.full_name}</span>
                        <span className="text-xs text-muted-foreground">{p.phone}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {!showPatientSearch && form.patient_id && (
            <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
              <CheckCircle2 className="size-5 text-emerald-500" />
              <span className="font-medium">المريض: {patientSearch || 'مريض محدد'}</span>
              <Button variant="ghost" size="sm" className="mr-auto" onClick={() => setShowPatientSearch(true)}>تغيير</Button>
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1"><CalendarDays className="size-4" /> تاريخ الجلسة *</Label>
              <Input type="datetime-local" value={form.session_date} onChange={e => updateField('session_date', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1"><Stethoscope className="size-4" /> نوع الجلسة *</Label>
              <Input value={form.session_type} onChange={e => updateField('session_type', e.target.value)} placeholder="مثال: كشف، جلسة ليزر..." />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1"><Clock className="size-4" /> المدة (دقيقة)</Label>
              <Input type="number" value={form.duration_minutes} onChange={e => updateField('duration_minutes', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>الطبيب</Label>
              <select value={form.doctor_id} onChange={e => updateField('doctor_id', e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">— اختر الطبيب —</option>
                {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>الحالة</Label>
              <select value={form.status} onChange={e => updateField('status', e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="scheduled">مجدولة</option>
                <option value="in_progress">قيد التنفيذ</option>
                <option value="completed">مكتملة</option>
                <option value="cancelled">ملغاة</option>
                <option value="no_show">لم يحضر</option>
                <option value="postponed">مؤجلة</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1"><Target className="size-4" /> توقيع الطبيب</Label>
              <Input value={form.doctor_signature} onChange={e => updateField('doctor_signature', e.target.value)} placeholder="اسم الطبيب / التوقيع الإلكتروني" />
            </div>
          </div>

          {/* Templates */}
          {templates.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => setShowTemplates(!showTemplates)}>
                  <FileText className="size-4" />
                  قوالب جاهزة
                  <ChevronDown className={`size-3 transition-transform ${showTemplates ? 'rotate-180' : ''}`} />
                </Button>
              </div>
              {showTemplates && (
                <div className="flex flex-wrap gap-2">
                  {templates.map(t => (
                    <button
                      key={t.id}
                      onClick={() => applyTemplate(t)}
                      className="px-3 py-1.5 text-sm bg-muted hover:bg-primary/10 rounded-lg border transition-colors"
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Clinical Details */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">التفاصيل السريرية</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>الشكوى الحالية</Label>
                <Textarea value={form.chief_complaint} onChange={e => updateField('chief_complaint', e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>الملاحظات السريرية</Label>
                <Textarea value={form.clinical_notes} onChange={e => updateField('clinical_notes', e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>التشخيص</Label>
                <Textarea value={form.diagnosis} onChange={e => updateField('diagnosis', e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>الإجراءات التي تمت</Label>
                <Textarea value={form.procedures_performed} onChange={e => updateField('procedures_performed', e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Pill className="size-4" /> الأدوية / الوصفات</Label>
                <Textarea value={form.medications} onChange={e => updateField('medications', e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Lightbulb className="size-4" /> التوصيات</Label>
                <Textarea value={form.recommendations} onChange={e => updateField('recommendations', e.target.value)} rows={3} />
              </div>
            </div>
          </div>

          {/* Follow-up */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">المتابعة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>الخطة العلاجية</Label>
                <Textarea value={form.treatment_plan} onChange={e => updateField('treatment_plan', e.target.value)} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>عدد الجلسات المطلوبة</Label>
                <Input type="number" value={form.sessions_required} onChange={e => updateField('sessions_required', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>عدد الجلسات المنجزة</Label>
                <Input type="number" value={form.sessions_completed} onChange={e => updateField('sessions_completed', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><CalendarDays className="size-4" /> موعد الجلسة القادمة</Label>
                <Input type="datetime-local" value={form.next_visit_date} onChange={e => updateField('next_visit_date', e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>ملاحظات المتابعة</Label>
                <Textarea value={form.follow_up_notes} onChange={e => updateField('follow_up_notes', e.target.value)} rows={2} />
              </div>
            </div>
          </div>

          {/* Financial */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">الجانب المالي</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><CreditCard className="size-4" /> تكلفة الجلسة</Label>
                <Input type="number" value={form.cost} onChange={e => updateField('cost', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>المبلغ المدفوع</Label>
                <Input type="number" value={form.amount_paid} onChange={e => updateField('amount_paid', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>طريقة الدفع</Label>
                <select value={form.payment_method} onChange={e => updateField('payment_method', e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="cash">نقدي</option>
                  <option value="card">بطاقة</option>
                  <option value="bank_transfer">تحويل بنكي</option>
                  <option value="other">أخرى</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-card border-t p-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {session ? 'حفظ التعديلات' : 'إنشاء الجلسة'}
          </Button>
        </div>
      </div>
    </div>
  );
}
