import { Star, Phone, Mail, MapPin, Clock, CheckCircle2, Instagram, Facebook, MessageCircle, Send as SendIcon } from 'lucide-react';
import { ContentBlock } from '@/stores/contentStore';
import type { PublicClinicData } from '@/lib/clinicService';

interface Props {
  blocks: ContentBlock[];
  publicData?: PublicClinicData | null;
}

export default function ContentPreview({ blocks, publicData }: Props) {
  return (
    <div className="text-right" dir="rtl">
      {blocks.map(block => <PreviewBlock key={block.id} block={block} publicData={publicData} />)}
    </div>
  );
}

function PreviewBlock({ block, publicData }: { block: ContentBlock; publicData?: PublicClinicData | null }) {
  switch (block.type) {
    case 'hero': return <HeroPreview data={block.data} />;
    case 'about': return <AboutPreview data={block.data} />;
    case 'services': return <ServicesPreview data={block.data} publicData={publicData} />;
    case 'doctors': return <DoctorsPreview data={block.data} publicData={publicData} />;
    case 'reviews': return <ReviewsPreview data={block.data} publicData={publicData} />;
    case 'contact': return <ContactPreview data={block.data} publicData={publicData} />;
    case 'faq': return <FAQPreview data={block.data} />;
    case 'gallery': return <GalleryPreview data={block.data} />;
    default: return null;
  }
}

function HeroPreview({ data }: { data: Record<string, unknown> }) {
  const bgImage = data.backgroundImage as string;
  return (
    <section className="relative min-h-[280px] flex items-center justify-center overflow-hidden">
      {bgImage ? <div className="absolute inset-0"><img src={bgImage} alt="" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-l from-black/70 to-black/40" /></div> : <div className="absolute inset-0 bg-gradient-to-bl from-[#1E88E5] to-[#1565C0]" />}
      <div className="relative z-10 text-center text-white px-6 py-12">
        <h1 className="text-2xl sm:text-3xl font-bold mb-3">{(data.title as string) || 'عنوان رئيسي'}</h1>
        <p className="text-sm sm:text-base opacity-90 max-w-lg mx-auto mb-6">{(data.subtitle as string) || 'وصف تعريفي'}</p>
        {data.ctaText && <button className="px-6 py-2.5 bg-white text-[#1E88E5] rounded-lg font-medium text-sm hover:bg-white/90 transition-colors">{data.ctaText as string}</button>}
      </div>
    </section>
  );
}

function AboutPreview({ data }: { data: Record<string, unknown> }) {
  const features = (data.features as string[]) || [];
  return (
    <section className="px-6 py-10">
      <h2 className="text-xl font-bold mb-4">{(data.title as string) || 'من نحن'}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4">{(data.description as string) || 'وصف العيادة'}</p>
          {features.length > 0 && <ul className="space-y-2">{features.map((f, i) => <li key={i} className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 text-green-500 shrink-0" />{f}</li>)}</ul>}
        </div>
        {data.image && <img src={data.image as string} alt="" className="w-full h-48 object-cover rounded-xl" />}
      </div>
    </section>
  );
}

function ServicesPreview({ data, publicData }: { data: Record<string, unknown>; publicData?: PublicClinicData | null }) {
  const services = publicData?.services || [];
  return (
    <section className="px-6 py-10 bg-gray-50 dark:bg-gray-900/50">
      <h2 className="text-xl font-bold mb-2">{(data.title as string) || 'خدماتنا'}</h2>
      {data.subtitle && <p className="text-sm text-gray-500 mb-6">{data.subtitle as string}</p>}
      {services.length ? <div className="grid grid-cols-2 gap-3">{services.slice(0, 6).map(service => <div key={service.id} className="p-3 rounded-lg bg-white dark:bg-gray-800 border text-center"><p className="text-sm font-medium mb-1">{service.name}</p><p className="text-xs text-gray-500">{service.price_range || 'السعر يحدد في العيادة'}</p></div>)}</div> : <EmptyPreview message="لا توجد خدمات مضافة بعد" />}
    </section>
  );
}

function DoctorsPreview({ data, publicData }: { data: Record<string, unknown>; publicData?: PublicClinicData | null }) {
  const doctors = publicData?.doctors || [];
  return (
    <section className="px-6 py-10">
      <h2 className="text-xl font-bold mb-2">{(data.title as string) || 'فريقنا الطبي'}</h2>
      {data.subtitle && <p className="text-sm text-gray-500 mb-6">{data.subtitle as string}</p>}
      {doctors.length ? <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{doctors.slice(0, 6).map(doctor => <div key={doctor.id} className="p-3 rounded-lg border text-center"><img src={doctor.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=1E88E5&color=fff&size=100`} alt={doctor.name} className="size-12 rounded-full mx-auto mb-2 object-cover" /><p className="text-sm font-medium">{doctor.name}</p><p className="text-xs text-gray-500">{doctor.specialty}</p><div className="flex items-center justify-center gap-1 mt-1"><Star className="size-3 text-yellow-500 fill-yellow-500" /><span className="text-xs">{Number(doctor.rating_avg || 0).toFixed(1)}</span></div></div>)}</div> : <EmptyPreview message="لا يوجد أطباء مضافون بعد" />}
    </section>
  );
}

function ReviewsPreview({ data, publicData }: { data: Record<string, unknown>; publicData?: PublicClinicData | null }) {
  const reviews = publicData?.reviews || [];
  return (
    <section className="px-6 py-10 bg-gray-50 dark:bg-gray-900/50">
      <h2 className="text-xl font-bold mb-2">{(data.title as string) || 'آراء المرضى'}</h2>
      {data.subtitle && <p className="text-sm text-gray-500 mb-6">{data.subtitle as string}</p>}
      {reviews.length ? <div className="space-y-3">{reviews.slice(0, 5).map(review => <div key={review.id} className="p-3 rounded-lg bg-white dark:bg-gray-800 border"><div className="flex items-center gap-2 mb-2"><div className="size-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"><span className="text-xs font-bold text-blue-600">{review.patientName?.[0] || 'م'}</span></div><span className="text-sm font-medium">{review.patientName}</span><div className="flex gap-0.5 mr-auto">{Array.from({ length: Math.max(1, Number(review.rating || 0)) }).map((_, i) => <Star key={i} className="size-3 text-yellow-500 fill-yellow-500" />)}</div></div><p className="text-xs text-gray-600 dark:text-gray-300">{review.comment}</p></div>)}</div> : <EmptyPreview message="لا توجد تقييمات حقيقية بعد" />}
    </section>
  );
}

function ContactPreview({ data, publicData }: { data: Record<string, unknown>; publicData?: PublicClinicData | null }) {
  const clinic = publicData?.clinic;
  const sl = (clinic?.social_links || {}) as Record<string, string>;
  const cleanOrFallback = (value: unknown, fallback: string) => {
    const text = String(value || '').trim();
    const isOldDemo = /\+966|elite-medical\.sa|الرياض|حي الملقا/.test(text);
    return (!text || isOldDemo) ? fallback : text;
  };
  const phone = cleanOrFallback(data.phone, clinic?.phone || '');
  const email = cleanOrFallback(data.email, clinic?.email || '');
  const address = cleanOrFallback(data.address, clinic?.address || clinic?.city || '');
  const workingHours = cleanOrFallback(data.workingHours, 'راجع العيادة لمعرفة أوقات الدوام');

  const makeTel = (p: string) => `tel:${p.replace(/[^+\d]/g, '')}`;
  const makeWa = (v?: string) => {
    if (!v) return '';
    const s = String(v);
    if (s.includes('wa.me') || s.includes('whatsapp') || s.startsWith('http')) return s;
    return `https://wa.me/${s.replace(/[^0-9]/g, '')}`;
  };
  const waHref = makeWa((data.whatsapp as string) || sl.whatsapp || '');
  const telegramHref = ((data.telegram as string) || sl.telegram || '') ? ( ((data.telegram as string) || sl.telegram || '').startsWith('http') ? ((data.telegram as string) || sl.telegram || '') : `https://t.me/${((data.telegram as string) || sl.telegram || '').replace(/^@/, '')}`) : '';
  const instagramHref = ((data.instagram as string) || sl.instagram || '') ? ( ((data.instagram as string) || sl.instagram || '').startsWith('http') ? ((data.instagram as string) || sl.instagram || '') : `https://instagram.com/${((data.instagram as string) || sl.instagram || '').replace(/^@/, '')}`) : '';
  const facebookHref = ((data.facebook as string) || sl.facebook || '') ? ( ((data.facebook as string) || sl.facebook || '').startsWith('http') ? ((data.facebook as string) || sl.facebook || '') : `https://facebook.com/${((data.facebook as string) || sl.facebook || '').replace(/^@/, '')}`) : '';
  const mapHref = (data.googleMaps as string) || sl.googleMaps || (data.mapUrl as string) || '';
  const wazeHref = (data.waze as string) || sl.waze || '';

  return (
    <section className="px-6 py-10">
      <h2 className="text-xl font-bold mb-4">{(data.title as string) || 'تواصل معنا'}</h2>
      <div className="space-y-3">
        {phone && (
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 text-blue-600"><Phone className="size-4" /></div>
            <div className="text-sm" dir="ltr">
              <a href={makeTel(phone)} className="hover:underline">{phone}</a>
              {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" className="ml-3 inline-flex items-center gap-2 text-sm text-white bg-emerald-500 hover:bg-emerald-600 px-3 py-1 rounded-lg"><MessageCircle className="size-4" />واتساب</a>}
            </div>
          </div>
        )}
        {email && (
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg flex items-center justify-center bg-green-100 dark:bg-green-900/30 text-green-600"><Mail className="size-4" /></div>
            <div className="text-sm" dir="ltr"><a href={`mailto:${email}`} className="hover:underline">{email}</a></div>
          </div>
        )}
        {address && (
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg flex items-center justify-center bg-purple-100 dark:bg-purple-900/30 text-purple-600"><MapPin className="size-4" /></div>
            <div className="text-sm">{mapHref ? <a href={mapHref} target="_blank" rel="noopener noreferrer" className="hover:underline">{address}</a> : <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{address}</a>}</div>
          </div>
        )}
        {workingHours && (
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg flex items-center justify-center bg-orange-100 dark:bg-orange-900/30 text-orange-600"><Clock className="size-4" /></div>
            <div className="text-sm">{workingHours}</div>
          </div>
        )}

        {(waHref || telegramHref || instagramHref || facebookHref || mapHref || wazeHref) && (
          <div className="flex items-center gap-3 mt-3">
            {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-emerald-50 text-emerald-600"><MessageCircle className="size-4" /></a>}
            {telegramHref && <a href={telegramHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-blue-50 text-blue-600"><SendIcon className="size-4" /></a>}
            {instagramHref && <a href={instagramHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-pink-50 text-pink-600"><Instagram className="size-4" /></a>}
            {facebookHref && <a href={facebookHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-blue-50 text-blue-600"><Facebook className="size-4" /></a>}
            {mapHref && <a href={mapHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-blue-50 text-blue-600"><MapPin className="size-4" /></a>}
            {wazeHref && <a href={wazeHref} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-blue-50 text-blue-600"><CheckCircle2 className="size-4" /></a>}
          </div>
        )}
      </div>
    </section>
  );
}

function EmptyPreview({ message }: { message: string }) {
  return <div className="p-6 rounded-lg border border-dashed text-center text-sm text-gray-500">{message}</div>;
}

function FAQPreview({ data }: { data: Record<string, unknown> }) {
  const items = (data.items as Array<{ question: string; answer: string }>) || [];
  return <section className="px-6 py-10 bg-gray-50 dark:bg-gray-900/50"><h2 className="text-xl font-bold mb-4">{(data.title as string) || 'أسئلة شائعة'}</h2><div className="space-y-3">{items.length ? items.map((item, i) => <div key={i} className="p-3 rounded-lg bg-white dark:bg-gray-800 border"><p className="text-sm font-medium mb-1">{item.question}</p><p className="text-xs text-gray-600 dark:text-gray-300">{item.answer}</p></div>) : <EmptyPreview message="لا توجد أسئلة بعد" />}</div></section>;
}

function GalleryPreview({ data }: { data: Record<string, unknown> }) {
  const images = (data.images as string[]) || [];
  return <section className="px-6 py-10"><h2 className="text-xl font-bold mb-4">{(data.title as string) || 'معرض الصور'}</h2>{images.length > 0 ? <div className="grid grid-cols-3 gap-2">{images.map((img, i) => <img key={i} src={img} alt="" className="w-full aspect-square rounded-lg object-cover" />)}</div> : <div className="h-32 rounded-lg border-2 border-dashed flex items-center justify-center"><p className="text-xs text-gray-400">لا توجد صور بعد</p></div>}</section>;
}
