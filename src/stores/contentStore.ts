export interface ContentBlock {
  id: string;
  type: 'hero' | 'about' | 'services' | 'doctors' | 'reviews' | 'contact' | 'faq' | 'gallery';
  visible: boolean;
  order: number;
  data: Record<string, unknown>;
}

export interface ClinicContent {
  blocks: ContentBlock[];
  lastSaved: string | null;
  isDraft: boolean;
}

const DEFAULT_BLOCKS: ContentBlock[] = [
  {
    id: 'block-hero',
    type: 'hero',
    visible: true,
    order: 0,
    data: {
      title: 'رعاية صحية متميزة بأحدث التقنيات',
      subtitle: 'فريق طبي متخصص يضم نخبة الاستشاريين لتقديم أفضل رعاية صحية شاملة لك ولعائلتك',
      backgroundImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&h=400&fit=crop',
      ctaText: 'احجز موعدك الآن',
      ctaLink: '/clinic/clinic-001/book',
    },
  },
  {
    id: 'block-about',
    type: 'about',
    visible: true,
    order: 1,
    data: {
      title: 'من نحن',
      description: 'تأسست العيادة لتقديم رعاية طبية عراقية حديثة لتكون مركزًا طبيًا متكاملًا يقدم خدمات صحية عالية الجودة. نجمع بين الخبرة الطبية المتقدمة والتقنيات الحديثة لضمان أفضل نتائج علاجية.',
      image: 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=600&h=400&fit=crop',
      features: ['فريق طبي متخصص', 'أحدث الأجهزة', 'بيئة آمنة ومعقمة', 'خدمة على مدار الساعة'],
    },
  },
  {
    id: 'block-services',
    type: 'services',
    visible: true,
    order: 2,
    data: {
      title: 'خدماتنا',
      subtitle: 'نقدم مجموعة متكاملة من الخدمات الطبية والتشخيصية',
    },
  },
  {
    id: 'block-doctors',
    type: 'doctors',
    visible: true,
    order: 3,
    data: {
      title: 'فريقنا الطبي',
      subtitle: 'نخبة من الأطباء والاستشاريين المتخصصين',
    },
  },
  {
    id: 'block-reviews',
    type: 'reviews',
    visible: true,
    order: 4,
    data: {
      title: 'آراء مرضانا',
      subtitle: 'تظهر التقييمات الحقيقية بعد استقبال آراء المرضى',
    },
  },
  {
    id: 'block-contact',
    type: 'contact',
    visible: true,
    order: 5,
    data: {
      title: 'تواصل معنا',
      phone: '+9647700000000',
      email: 'info@cliniclink.iq',
      address: 'بغداد، العراق',
      mapUrl: '',
      googleMaps: '',
      waze: '',
      whatsapp: '',
      telegram: '',
      instagram: '',
      facebook: '',
      workingHours: 'الأحد - الخميس: 9 ص - 5 م',
    },
  },
];


let cachedContent: ClinicContent | null = null;

export function getDefaultContent(): ClinicContent {
  return { blocks: DEFAULT_BLOCKS, lastSaved: null, isDraft: true };
}

export function getContent(): ClinicContent {
  return cachedContent || getDefaultContent();
}

export function saveContent(content: ClinicContent): void {
  cachedContent = { ...content, lastSaved: new Date().toISOString(), isDraft: false };
}

export function saveDraft(content: ClinicContent): void {
  cachedContent = { ...content, isDraft: true };
}

export function resetContent(): ClinicContent {
  cachedContent = getDefaultContent();
  return cachedContent;
}
