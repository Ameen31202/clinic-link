import { useState, useCallback, useEffect } from 'react';
import {
  GripVertical, Eye, EyeOff, Pencil, Trash2, Save,
  RotateCcw, Monitor, Smartphone, CheckCircle2, FileWarning,
  Image as ImageIcon, Type, Layout, Users, Star, Phone, HelpCircle, ImagePlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ContentBlock, ClinicContent, getContent, saveContent, saveDraft, resetContent } from '@/stores/contentStore';
import ContentBlockEditor from '@/components/features/ContentBlockEditor';
import ContentPreview from '@/components/features/ContentPreview';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type ClinicContentPayload, type PublicClinicData } from '@/lib/clinicService';

const BLOCK_ICONS: Record<string, typeof Layout> = {
  hero: Layout,
  about: Type,
  services: ImagePlus,
  doctors: Users,
  reviews: Star,
  contact: Phone,
  faq: HelpCircle,
  gallery: ImageIcon,
};

const BLOCK_LABELS: Record<string, string> = {
  hero: 'القسم الرئيسي',
  about: 'من نحن',
  services: 'الخدمات',
  doctors: 'الأطباء',
  reviews: 'التقييمات',
  contact: 'التواصل',
  faq: 'أسئلة شائعة',
  gallery: 'معرض الصور',
};

export default function ContentEditor() {
  const [content, setContent] = useState<ClinicContent>(getContent);
  const activeClinicId = clinicService.getActiveClinicId() || 'clinic-001';
  const [editingBlock, setEditingBlock] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [showPreview, setShowPreview] = useState(false);
  const [publicData, setPublicData] = useState<PublicClinicData | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    Promise.all([
      clinicService.getContent(activeClinicId).catch((error: unknown): null => { console.error('Failed to load content from MySQL:', error); return null; }),
      clinicService.getPublicData(activeClinicId).catch((error: unknown): null => { console.error('Failed to load public data from MySQL:', error); return null; }),
    ]).then(([dbContent, liveData]) => {
      if (!mounted) return;
      if (dbContent) setContent(dbContent as ClinicContent);
      if (liveData) setPublicData(liveData as PublicClinicData);
    });
    return () => { mounted = false; };
  }, [activeClinicId]);

  const sortedBlocks = [...content.blocks].sort((a, b) => a.order - b.order);

  const handleSave = useCallback(async () => {
    const payload: ClinicContentPayload = { ...content, lastSaved: new Date().toISOString(), isDraft: false };
    saveContent(payload);
    const saved = await clinicService.saveContent(activeClinicId, payload);
    setContent(saved as ClinicContent);
    toast({ title: 'تم الحفظ والنشر', description: 'تم نشر التعديلات على صفحة العيادة بنجاح.' });
  }, [activeClinicId, content, toast]);

  const handleSaveDraft = useCallback(async () => {
    const payload: ClinicContentPayload = { ...content, isDraft: true };
    saveDraft(payload);
    const saved = await clinicService.saveContent(activeClinicId, payload);
    setContent(saved as ClinicContent);
    toast({ title: 'تم حفظ المسودة', description: 'يمكنك متابعة التعديل لاحقًا.' });
  }, [activeClinicId, content, toast]);

  const handleReset = useCallback(async () => {
    const fresh = resetContent();
    const saved = await clinicService.saveContent(activeClinicId, fresh);
    setContent(saved as ClinicContent);
    setEditingBlock(null);
    toast({ title: 'تم الاستعادة', description: 'تم استعادة المحتوى الافتراضي.' });
  }, [activeClinicId, toast]);

  const toggleVisibility = (blockId: string) => {
    setContent(prev => ({
      ...prev,
      blocks: prev.blocks.map(b => b.id === blockId ? { ...b, visible: !b.visible } : b),
    }));
  };

  const updateBlockData = (blockId: string, data: Record<string, unknown>) => {
    setContent(prev => ({
      ...prev,
      blocks: prev.blocks.map(b => b.id === blockId ? { ...b, data } : b),
    }));
  };

  const removeBlock = (blockId: string) => {
    setContent(prev => ({
      ...prev,
      blocks: prev.blocks.filter(b => b.id !== blockId),
    }));
    if (editingBlock === blockId) setEditingBlock(null);
  };

  const addBlock = (type: ContentBlock['type']) => {
    const newBlock: ContentBlock = {
      id: `block-${type}-${Date.now()}`,
      type,
      visible: true,
      order: content.blocks.length,
      data: getDefaultBlockData(type),
    };
    setContent(prev => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
    setEditingBlock(newBlock.id);
  };

  // Drag and drop handlers
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragEnd = () => {
    if (draggedIndex !== null && dragOverIndex !== null && draggedIndex !== dragOverIndex) {
      const newBlocks = [...sortedBlocks];
      const [moved] = newBlocks.splice(draggedIndex, 1);
      newBlocks.splice(dragOverIndex, 0, moved);
      const reordered = newBlocks.map((block, i) => ({ ...block, order: i }));
      setContent(prev => ({ ...prev, blocks: reordered }));
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Full-screen preview mode
  if (showPreview) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setShowPreview(false)}>
              العودة للمحرر
            </Button>
            <div className="flex items-center border rounded-lg overflow-hidden">
              <button
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${previewMode === 'desktop' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                onClick={() => setPreviewMode('desktop')}
              >
                <Monitor className="size-4" />
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${previewMode === 'mobile' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                onClick={() => setPreviewMode('mobile')}
              >
                <Smartphone className="size-4" />
              </button>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">معاينة مباشرة</Badge>
        </div>
        <div className={`mx-auto border rounded-xl overflow-hidden bg-white dark:bg-gray-950 shadow-lg transition-all ${previewMode === 'mobile' ? 'max-w-[390px]' : 'w-full'}`}>
          <ContentPreview blocks={sortedBlocks.filter(b => b.visible)} publicData={publicData} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">محرر المحتوى</h1>
          <p className="text-sm text-muted-foreground">عدّل صفحة عيادتك بسهولة — سحب وإفلات لترتيب الأقسام</p>
        </div>
        <div className="flex items-center gap-2">
          {content.isDraft && (
            <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-300">
              <FileWarning className="size-3" /> مسودة
            </Badge>
          )}
          {content.lastSaved && !content.isDraft && (
            <Badge variant="outline" className="gap-1 text-green-600 border-green-300">
              <CheckCircle2 className="size-3" /> منشور
            </Badge>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border bg-card">
        <Button size="sm" onClick={handleSave} className="gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
          <Save className="size-3.5" /> نشر
        </Button>
        <Button size="sm" variant="outline" onClick={handleSaveDraft} className="gap-1.5">
          <Save className="size-3.5" /> حفظ مسودة
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShowPreview(true)} className="gap-1.5">
          <Eye className="size-3.5" /> معاينة
        </Button>
        <Button size="sm" variant="ghost" onClick={handleReset} className="gap-1.5 text-destructive hover:text-destructive">
          <RotateCcw className="size-3.5" /> استعادة الافتراضي
        </Button>
        <div className="flex-1" />
        {content.lastSaved && (
          <span className="text-xs text-muted-foreground">
            آخر حفظ: {new Date(content.lastSaved).toLocaleString('ar-SA')}
          </span>
        )}
      </div>

      {/* Blocks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Block List */}
        <div className="lg:col-span-5 space-y-2">
          <h3 className="text-sm font-semibold mb-3">أقسام الصفحة</h3>
          {sortedBlocks.map((block, index) => {
            const Icon = BLOCK_ICONS[block.type] || Layout;
            const isEditing = editingBlock === block.id;
            const isDragTarget = dragOverIndex === index && draggedIndex !== index;

            return (
              <div
                key={block.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`group flex items-center gap-3 p-3 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                  isEditing ? 'border-primary bg-primary/5 shadow-sm' : 'bg-card hover:bg-muted/50'
                } ${isDragTarget ? 'border-dashed border-primary/50 scale-[1.02]' : ''} ${
                  !block.visible ? 'opacity-50' : ''
                }`}
              >
                <GripVertical className="size-4 text-muted-foreground shrink-0" />
                <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isEditing ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                }`}>
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{BLOCK_LABELS[block.type]}</p>
                  <p className="text-xs text-muted-foreground">ترتيب {index + 1}</p>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => toggleVisibility(block.id)}
                    className="size-7 rounded-md flex items-center justify-center hover:bg-muted"
                    title={block.visible ? 'إخفاء' : 'إظهار'}
                  >
                    {block.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </button>
                  <button
                    onClick={() => setEditingBlock(isEditing ? null : block.id)}
                    className="size-7 rounded-md flex items-center justify-center hover:bg-muted"
                    title="تعديل"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={() => removeBlock(block.id)}
                    className="size-7 rounded-md flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/20 text-destructive"
                    title="حذف"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add Block */}
          <div className="pt-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">إضافة قسم جديد</p>
            <div className="grid grid-cols-4 gap-2">
              {(['hero', 'about', 'services', 'doctors', 'reviews', 'contact', 'faq', 'gallery'] as const).map(type => {
                const Icon = BLOCK_ICONS[type] || Layout;
                return (
                  <button
                    key={type}
                    onClick={() => addBlock(type)}
                    className="flex flex-col items-center gap-1 p-2.5 rounded-lg border border-dashed hover:border-primary hover:bg-primary/5 transition-colors"
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">{BLOCK_LABELS[type]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Editor Panel */}
        <div className="lg:col-span-7">
          {editingBlock ? (
            <ContentBlockEditor
              block={content.blocks.find(b => b.id === editingBlock)!}
              onUpdate={(data) => updateBlockData(editingBlock, data)}
              onClose={() => setEditingBlock(null)}
            />
          ) : (
            <div className="rounded-xl border bg-card p-8 text-center">
              <div className="size-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Pencil className="size-7 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-1">اختر قسمًا للتعديل</h3>
              <p className="text-sm text-muted-foreground">
                انقر على أيقونة التعديل بجانب أي قسم لتخصيص محتواه
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getDefaultBlockData(type: ContentBlock['type']): Record<string, unknown> {
  switch (type) {
    case 'hero':
      return { title: 'عنوان رئيسي', subtitle: 'وصف تعريفي', backgroundImage: '', ctaText: 'احجز الآن', ctaLink: '' };
    case 'about':
      return { title: 'من نحن', description: 'أضف وصفًا عن عيادتك...', image: '', features: [] };
    case 'services':
      return { title: 'خدماتنا', subtitle: 'وصف مختصر' };
    case 'doctors':
      return { title: 'فريقنا الطبي', subtitle: 'وصف مختصر' };
    case 'reviews':
      return { title: 'آراء المرضى', subtitle: '' };
    case 'contact':
      return { title: 'تواصل معنا', phone: '', email: '', address: '', workingHours: '', whatsapp: '', telegram: '', instagram: '', facebook: '', googleMaps: '', waze: '' };
    case 'faq':
      return { title: 'أسئلة شائعة', items: [{ question: 'سؤال؟', answer: 'إجابة' }] };
    case 'gallery':
      return { title: 'معرض الصور', images: [] };
    default:
      return {};
  }
}
