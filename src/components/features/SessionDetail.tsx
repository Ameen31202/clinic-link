import { useState, useEffect } from 'react';
import {
  X, Edit3, FileText, CalendarDays, Clock, User, Stethoscope,
  Pill, Lightbulb, Target, CreditCard, ClipboardList, Image,
  FileImage, Scan, TestTube, File, Trash2, ExternalLink, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbSession, type DbSessionAttachment } from '@/lib/clinicService';
import { getErrorMessage } from '@/lib/errors';

interface SessionDetailProps {
  session: DbSession;
  onClose: () => void;
  onEdit: () => void;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  scheduled: { label: 'مجدولة', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  in_progress: { label: 'قيد التنفيذ', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  completed: { label: 'مكتملة', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  cancelled: { label: 'ملغاة', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  no_show: { label: 'لم يحضر', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
  postponed: { label: 'مؤجلة', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' },
};

const fileTypeConfig: Record<string, { label: string; icon: typeof Image }> = {
  before_after_image: { label: 'صورة قبل/بعد', icon: FileImage },
  xray: { label: 'أشعة', icon: Scan },
  lab_result: { label: 'تحليل', icon: TestTube },
  pdf: { label: 'PDF', icon: File },
  document: { label: 'مستند', icon: FileText },
  photo: { label: 'صورة', icon: Image },
  other: { label: 'ملف', icon: File },
};

function formatDate(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

export default function SessionDetail({ session, onClose, onEdit }: SessionDetailProps) {
  const { toast } = useToast();
  const [attachments, setAttachments] = useState<DbSessionAttachment[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(true);

  useEffect(() => {
    clinicService.getSessionAttachments(session.id)
      .then(setAttachments)
      .catch(() => {})
      .finally(() => setLoadingAttachments(false));
  }, [session.id]);

  const handleDeleteAttachment = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المرفق؟')) return;
    try {
      await clinicService.deleteSessionAttachment(id);
      setAttachments(prev => prev.filter(a => a.id !== id));
      toast({ title: 'تم الحذف', description: 'تم حذف المرفق بنجاح' });
    } catch (err) {
      toast({ title: 'خطأ', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  const st = statusConfig[session.status] || statusConfig.scheduled;

  const Section = ({ title, icon: Icon, children, empty }: { title: string; icon: typeof FileText; children: React.ReactNode; empty?: boolean }) => (
    <div className={`bg-muted/30 rounded-xl p-4 ${empty ? 'opacity-50' : ''}`}>
      <h4 className="font-semibold text-sm flex items-center gap-2 mb-3 text-muted-foreground">
        <Icon className="size-4" />
        {title}
      </h4>
      {children ? (
        <div className="text-sm leading-relaxed whitespace-pre-wrap">{children}</div>
      ) : (
        <p className="text-sm text-muted-foreground italic">—</p>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-card border-b p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">تفاصيل الجلسة #{session.session_number}</h2>
            <Badge className={st.color}>{st.label}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onEdit}><Edit3 className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={onClose}><X className="size-5" /></Button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Header Info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-primary/5 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><User className="size-3" /> المريض</p>
              <p className="font-semibold mt-1">{session.patient_name || '—'}</p>
            </div>
            <div className="bg-primary/5 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Stethoscope className="size-3" /> الطبيب</p>
              <p className="font-semibold mt-1">{session.doctor_name || '—'}</p>
            </div>
            <div className="bg-primary/5 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><CalendarDays className="size-3" /> التاريخ</p>
              <p className="font-semibold mt-1">{session.session_date ? formatDate(session.session_date) : '—'}</p>
              <p className="text-xs text-muted-foreground">{session.session_date ? formatTime(session.session_date) : ''}</p>
            </div>
            <div className="bg-primary/5 rounded-lg p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="size-3" /> المدة</p>
              <p className="font-semibold mt-1">{session.duration_minutes ? `${session.duration_minutes} دقيقة` : '—'}</p>
            </div>
          </div>

          {/* Session Type & Signature */}
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="text-sm px-3 py-1">{session.session_type}</Badge>
            {session.doctor_signature && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <ClipboardList className="size-4" />
                توقيع: {session.doctor_signature}
              </div>
            )}
          </div>

          {/* Clinical Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Section title="الشكوى الحالية" icon={FileText} empty={!session.chief_complaint}>
              {session.chief_complaint}
            </Section>
            <Section title="الملاحظات السريرية" icon={ClipboardList} empty={!session.clinical_notes}>
              {session.clinical_notes}
            </Section>
            <Section title="التشخيص" icon={Stethoscope} empty={!session.diagnosis}>
              {session.diagnosis}
            </Section>
            <Section title="الإجراءات التي تمت" icon={Target} empty={!session.procedures_performed}>
              {session.procedures_performed}
            </Section>
            <Section title="الأدوية / الوصفات" icon={Pill} empty={!session.medications}>
              {session.medications}
            </Section>
            <Section title="التوصيات" icon={Lightbulb} empty={!session.recommendations}>
              {session.recommendations}
            </Section>
          </div>

          {/* Follow-up */}
          <div className="border rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
              <Target className="size-4" />
              المتابعة
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">الخطة العلاجية</p>
                <p className="mt-1">{session.treatment_plan || '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">الجلسات المطلوبة / المنجزة</p>
                <p className="mt-1">{session.sessions_required || 0} / {session.sessions_completed || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">الجلسة القادمة</p>
                <p className="mt-1">{session.next_visit_date ? formatDate(session.next_visit_date) : '—'}</p>
              </div>
            </div>
            {session.follow_up_notes && (
              <div className="text-sm">
                <p className="text-muted-foreground text-xs">ملاحظات المتابعة</p>
                <p className="mt-1">{session.follow_up_notes}</p>
              </div>
            )}
          </div>

          {/* Financial */}
          <div className="border rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
              <CreditCard className="size-4" />
              الجانب المالي
            </h4>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-3">
                <p className="text-muted-foreground text-xs">التكلفة</p>
                <p className="font-bold text-emerald-700 dark:text-emerald-300 mt-1">{session.cost?.toLocaleString() || '0'} د.ع</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                <p className="text-muted-foreground text-xs">المدفوع</p>
                <p className="font-bold text-blue-700 dark:text-blue-300 mt-1">{session.amount_paid?.toLocaleString() || '0'} د.ع</p>
              </div>
              <div className={`rounded-lg p-3 ${(session.amount_remaining || 0) > 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-800'}`}>
                <p className="text-muted-foreground text-xs">المتبقي</p>
                <p className={`font-bold mt-1 ${(session.amount_remaining || 0) > 0 ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground'}`}>
                  {session.amount_remaining?.toLocaleString() || '0'} د.ع
                </p>
              </div>
            </div>
            {session.payment_method && (
              <p className="text-sm text-muted-foreground">طريقة الدفع: {session.payment_method === 'cash' ? 'نقدي' : session.payment_method === 'card' ? 'بطاقة' : session.payment_method === 'bank_transfer' ? 'تحويل بنكي' : session.payment_method}</p>
            )}
          </div>

          {/* Attachments */}
          <div className="border rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
              <Image className="size-4" />
              المرفقات ({attachments.length})
            </h4>
            {loadingAttachments ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : attachments.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">لا توجد مرفقات</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {attachments.map(att => {
                  const ft = fileTypeConfig[att.file_type] || fileTypeConfig.other;
                  const FtIcon = ft.icon;
                  return (
                    <div key={att.id} className="group relative bg-muted/50 rounded-lg p-3 hover:bg-muted transition-colors">
                      <div className="flex items-center gap-2 mb-2">
                        <FtIcon className="size-4 text-muted-foreground" />
                        <span className="text-xs font-medium">{ft.label}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{att.file_name}</p>
                      <div className="flex items-center gap-1 mt-2">
                        <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                          <ExternalLink className="size-3" /> فتح
                        </a>
                        <button onClick={() => handleDeleteAttachment(att.id)} className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1 mr-auto">
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
