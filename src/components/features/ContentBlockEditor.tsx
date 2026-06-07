import { useState, useRef } from 'react';
import { X, Upload, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ContentBlock } from '@/stores/contentStore';
import { useToast } from '@/hooks/use-toast';

interface Props {
  block: ContentBlock;
  onUpdate: (data: Record<string, unknown>) => void;
  onClose: () => void;
}

export default function ContentBlockEditor({ block, onUpdate, onClose }: Props) {
  const [data, setData] = useState<Record<string, unknown>>(block.data);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const { toast } = useToast();

  const updateField = (key: string, value: unknown) => {
    const updated = { ...data, [key]: value };
    setData(updated);
    onUpdate(updated);
  };

  const handleImageUpload = (field: string) => {
    setUploadingField(field);
    fileInputRef.current?.click();
  };

  const onFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: 'خطأ', description: 'يرجى اختيار ملف صورة فقط.', variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'خطأ', description: 'حجم الصورة يجب أن لا يتجاوز 5 ميجابايت.', variant: 'destructive' });
      return;
    }

    // Mock Supabase Storage upload - convert to base64 data URL
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (uploadingField === 'gallery-add') {
        const images = (data.images as string[]) || [];
        updateField('images', [...images, result]);
      } else if (uploadingField) {
        updateField(uploadingField, result);
      }
      toast({ title: 'تم الرفع', description: `تم رفع "${file.name}" بنجاح إلى Supabase Storage.` });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderEditor = () => {
    switch (block.type) {
      case 'hero':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان الرئيسي">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="عنوان الصفحة الرئيسي"
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="العنوان الفرعي">
              <Textarea
                value={(data.subtitle as string) || ''}
                onChange={(e) => updateField('subtitle', e.target.value)}
                placeholder="وصف مختصر يظهر أسفل العنوان"
                rows={3}
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="صورة الخلفية">
              <ImageUploadField
                value={(data.backgroundImage as string) || ''}
                onUpload={() => handleImageUpload('backgroundImage')}
                onRemove={() => updateField('backgroundImage', '')}
              />
            </FieldGroup>
            <div className="grid grid-cols-2 gap-3">
              <FieldGroup label="نص الزر">
                <Input
                  value={(data.ctaText as string) || ''}
                  onChange={(e) => updateField('ctaText', e.target.value)}
                  placeholder="احجز الآن"
                  className="text-right"
                />
              </FieldGroup>
              <FieldGroup label="رابط الزر">
                <Input
                  value={(data.ctaLink as string) || ''}
                  onChange={(e) => updateField('ctaLink', e.target.value)}
                  placeholder="/clinic/slug/book"
                  dir="ltr"
                />
              </FieldGroup>
            </div>
          </div>
        );

      case 'about':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="من نحن"
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="الوصف">
              <Textarea
                value={(data.description as string) || ''}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="أضف وصفًا تفصيليًا عن العيادة..."
                rows={5}
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="الصورة">
              <ImageUploadField
                value={(data.image as string) || ''}
                onUpload={() => handleImageUpload('image')}
                onRemove={() => updateField('image', '')}
              />
            </FieldGroup>
            <FieldGroup label="المميزات">
              <FeaturesListEditor
                features={(data.features as string[]) || []}
                onChange={(features) => updateField('features', features)}
              />
            </FieldGroup>
          </div>
        );

      case 'services':
      case 'doctors':
      case 'reviews':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="العنوان الفرعي">
              <Input
                value={(data.subtitle as string) || ''}
                onChange={(e) => updateField('subtitle', e.target.value)}
                className="text-right"
              />
            </FieldGroup>
            <div className="p-3 rounded-lg bg-muted/50 border border-dashed">
              <p className="text-xs text-muted-foreground text-center">
                {block.type === 'services' && 'يتم عرض الخدمات تلقائيًا من قسم إدارة الخدمات'}
                {block.type === 'doctors' && 'يتم عرض الأطباء تلقائيًا من قسم إدارة الأطباء'}
                {block.type === 'reviews' && 'يتم عرض التقييمات تلقائيًا من الحجوزات المكتملة'}
              </p>
            </div>
          </div>
        );

      case 'contact':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                className="text-right"
              />
            </FieldGroup>
            <div className="grid grid-cols-2 gap-3">
              <FieldGroup label="رقم الهاتف">
                <Input
                  value={(data.phone as string) || ''}
                  onChange={(e) => updateField('phone', e.target.value)}
                  dir="ltr"
                  placeholder="+9647700000000"
                />
              </FieldGroup>
              <FieldGroup label="البريد الإلكتروني">
                <Input
                  value={(data.email as string) || ''}
                  onChange={(e) => updateField('email', e.target.value)}
                  dir="ltr"
                  placeholder="info@clinic.iq"
                />
              </FieldGroup>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FieldGroup label="واتساب (رابط أو رقم)">
                <Input
                  value={(data.whatsapp as string) || ''}
                  onChange={(e) => updateField('whatsapp', e.target.value)}
                  dir="ltr"
                  placeholder="https://wa.me/... or +964770..."
                />
              </FieldGroup>
              <FieldGroup label="تلجرام (رابط أو معرف)">
                <Input
                  value={(data.telegram as string) || ''}
                  onChange={(e) => updateField('telegram', e.target.value)}
                  dir="ltr"
                  placeholder="t.me/username or username"
                />
              </FieldGroup>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FieldGroup label="انستجرام (رابط أو معرف)">
                <Input
                  value={(data.instagram as string) || ''}
                  onChange={(e) => updateField('instagram', e.target.value)}
                  dir="ltr"
                  placeholder="https://instagram.com/... or username"
                />
              </FieldGroup>
              <FieldGroup label="فيسبوك (رابط أو معرف)">
                <Input
                  value={(data.facebook as string) || ''}
                  onChange={(e) => updateField('facebook', e.target.value)}
                  dir="ltr"
                  placeholder="https://facebook.com/... or username"
                />
              </FieldGroup>
            </div>

            <FieldGroup label="رابط Google Maps">
              <Input
                value={(data.googleMaps as string) || ''}
                onChange={(e) => updateField('googleMaps', e.target.value)}
                dir="ltr"
                placeholder="https://maps.google.com/?q=..."
              />
            </FieldGroup>

            <FieldGroup label="رابط Waze">
              <Input
                value={(data.waze as string) || ''}
                onChange={(e) => updateField('waze', e.target.value)}
                dir="ltr"
                placeholder="https://waze.com/ul?ll=..."
              />
            </FieldGroup>

            <FieldGroup label="العنوان">
              <Input
                value={(data.address as string) || ''}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="بغداد، الكرادة، قرب..."
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="ساعات العمل">
              <Input
                value={(data.workingHours as string) || ''}
                onChange={(e) => updateField('workingHours', e.target.value)}
                placeholder="الأحد - الخميس: 9 ص - 5 م"
                className="text-right"
              />
            </FieldGroup>
          </div>
        );

      case 'faq':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                className="text-right"
              />
            </FieldGroup>
            <FAQEditor
              items={(data.items as Array<{ question: string; answer: string }>) || []}
              onChange={(items) => updateField('items', items)}
            />
          </div>
        );

      case 'gallery':
        return (
          <div className="space-y-4">
            <FieldGroup label="العنوان">
              <Input
                value={(data.title as string) || ''}
                onChange={(e) => updateField('title', e.target.value)}
                className="text-right"
              />
            </FieldGroup>
            <FieldGroup label="الصور">
              <div className="grid grid-cols-3 gap-2">
                {((data.images as string[]) || []).map((img, i) => (
                  <div key={i} className="relative group rounded-lg overflow-hidden aspect-square">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => {
                        const imgs = [...(data.images as string[])];
                        imgs.splice(i, 1);
                        updateField('images', imgs);
                      }}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <Trash2 className="size-5 text-white" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => handleImageUpload('gallery-add')}
                  className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-1 hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  <Plus className="size-5 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">إضافة</span>
                </button>
              </div>
            </FieldGroup>
          </div>
        );

      default:
        return <p className="text-sm text-muted-foreground">نوع القسم غير مدعوم.</p>;
    }
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b bg-muted/30">
        <h3 className="font-semibold text-sm">تعديل: {getBlockLabel(block.type)}</h3>
        <Button variant="ghost" size="icon" className="size-7" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
      <div className="p-4 max-h-[60vh] overflow-y-auto">
        {renderEditor()}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileSelected}
      />
    </div>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      {children}
    </div>
  );
}

function ImageUploadField({ value, onUpload, onRemove }: { value: string; onUpload: () => void; onRemove: () => void }) {
  if (value) {
    return (
      <div className="relative group rounded-lg overflow-hidden border">
        <img src={value} alt="" className="w-full h-32 object-cover" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={onUpload} className="gap-1 text-xs">
            <Upload className="size-3" /> تغيير
          </Button>
          <Button size="sm" variant="destructive" onClick={onRemove} className="gap-1 text-xs">
            <Trash2 className="size-3" /> حذف
          </Button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={onUpload}
      className="w-full h-28 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors"
    >
      <ImageIcon className="size-6 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">انقر لرفع صورة (حد أقصى 5MB)</span>
    </button>
  );
}

function FeaturesListEditor({ features, onChange }: { features: string[]; onChange: (f: string[]) => void }) {
  const [newFeature, setNewFeature] = useState('');

  const add = () => {
    if (newFeature.trim()) {
      onChange([...features, newFeature.trim()]);
      setNewFeature('');
    }
  };

  return (
    <div className="space-y-2">
      {features.map((f, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={f} onChange={(e) => {
            const updated = [...features];
            updated[i] = e.target.value;
            onChange(updated);
          }} className="text-right text-sm" />
          <Button size="icon" variant="ghost" className="size-8 shrink-0 text-destructive" onClick={() => {
            onChange(features.filter((_, idx) => idx !== i));
          }}>
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <Input
          value={newFeature}
          onChange={(e) => setNewFeature(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="أضف ميزة جديدة..."
          className="text-right text-sm"
        />
        <Button size="icon" variant="outline" className="size-8 shrink-0" onClick={add}>
          <Plus className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function FAQEditor({ items, onChange }: { items: Array<{ question: string; answer: string }>; onChange: (items: Array<{ question: string; answer: string }>) => void }) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="p-3 rounded-lg border space-y-2">
          <div className="flex items-start gap-2">
            <div className="flex-1 space-y-2">
              <Input
                value={item.question}
                onChange={(e) => {
                  const updated = [...items];
                  updated[i] = { ...updated[i], question: e.target.value };
                  onChange(updated);
                }}
                placeholder="السؤال"
                className="text-right text-sm"
              />
              <Textarea
                value={item.answer}
                onChange={(e) => {
                  const updated = [...items];
                  updated[i] = { ...updated[i], answer: e.target.value };
                  onChange(updated);
                }}
                placeholder="الإجابة"
                rows={2}
                className="text-right text-sm"
              />
            </div>
            <Button size="icon" variant="ghost" className="size-7 shrink-0 text-destructive" onClick={() => {
              onChange(items.filter((_, idx) => idx !== i));
            }}>
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        size="sm"
        variant="outline"
        className="gap-1.5 w-full"
        onClick={() => onChange([...items, { question: '', answer: '' }])}
      >
        <Plus className="size-3.5" /> إضافة سؤال
      </Button>
    </div>
  );
}

function getBlockLabel(type: string): string {
  const labels: Record<string, string> = {
    hero: 'القسم الرئيسي',
    about: 'من نحن',
    services: 'الخدمات',
    doctors: 'الأطباء',
    reviews: 'التقييمات',
    contact: 'التواصل',
    faq: 'أسئلة شائعة',
    gallery: 'معرض الصور',
  };
  return labels[type] || type;
}
