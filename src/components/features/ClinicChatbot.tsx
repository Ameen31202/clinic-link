import { useState, useRef, useEffect } from 'react';
import {
  MessageCircle, X, Send, Bot, User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Clinic, Service, Doctor } from '@/types';

interface Message {
  id: string;
  text: string;
  sender: 'bot' | 'user';
  timestamp: Date;
  actions?: QuickAction[];
}

interface QuickAction {
  label: string;
  query: string;
}

interface ClinicChatbotProps {
  clinic: Clinic;
  doctors: Doctor[];
  services: Service[];
  workingHours?: { day: string; hours: string }[];
  socialLinks?: {
    whatsapp?: string;
    googleMaps?: string;
  };
}

const DAYS_AR: Record<string, string> = {
  sunday: 'الأحد',
  monday: 'الاثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
  saturday: 'السبت',
};

function generateId() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function ClinicChatbot({ clinic, doctors, services, workingHours, socialLinks }: ClinicChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const defaultWorkingHours = workingHours || [
    { day: 'السبت - الخميس', hours: '8:00 ص - 10:00 م' },
    { day: 'الجمعة', hours: '4:00 م - 10:00 م' },
  ];

  // Initial welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: generateId(),
          text: `مرحبًا بك في ${clinic.name}! 👋\n\nأنا المساعد الآلي للعيادة. كيف يمكنني مساعدتك؟`,
          sender: 'bot',
          timestamp: new Date(),
          actions: [
            { label: '📅 المواعيد المتاحة', query: 'المواعيد المتاحة' },
            { label: '📍 موقع العيادة', query: 'موقع العيادة' },
            { label: '💰 الخدمات والأسعار', query: 'الخدمات والأسعار' },
            { label: '👨‍⚕️ الأطباء', query: 'الأطباء' },
            { label: '🕐 ساعات العمل', query: 'ساعات العمل' },
            { label: '🔍 حالة حجزي', query: 'حالة حجزي' },
          ],
        },
      ]);
    }
  }, [isOpen, messages.length, clinic.name]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const processMessage = (userText: string): { text: string; actions?: QuickAction[] } => {
    const lower = userText.toLowerCase().trim();
    const text = userText.trim();

    // --- المواعيد المتاحة ---
    if (
      text.includes('موعد') || text.includes('مواعيد') || text.includes('حجز') ||
      text.includes('متاح') || text.includes('أحجز') || text.includes('احجز') ||
      lower.includes('book') || lower.includes('appointment') || lower.includes('available')
    ) {
      const availableDocs = doctors.filter(d => d.status === 'available');
      const docList = availableDocs.slice(0, 4).map(d => `• ${d.name} (${d.specialty})`).join('\n');

      return {
        text: `📅 الأطباء المتاحون حاليًا:\n\n${docList}\n\n⏰ ساعات الحجز:\n${defaultWorkingHours.map(h => `• ${h.day}: ${h.hours}`).join('\n')}\n\nيمكنك حجز موعدك مباشرة من صفحة العيادة أو عبر الرابط أدناه.`,
        actions: [
          { label: '📋 تفاصيل طبيب معين', query: 'تفاصيل الأطباء' },
          { label: '💰 أسعار الخدمات', query: 'الخدمات والأسعار' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- موقع العيادة ---
    if (
      text.includes('موقع') || text.includes('عنوان') || text.includes('مكان') ||
      text.includes('خريطة') || text.includes('وين') || text.includes('فين') ||
      text.includes('العنوان') || lower.includes('location') || lower.includes('address') ||
      lower.includes('map') || text.includes('كيف اوصل') || text.includes('الطريق')
    ) {
      const mapLink = socialLinks?.googleMaps || 'https://maps.google.com/?q=33.3152,44.3661';
      return {
        text: `📍 موقع العيادة:\n\n🏥 ${clinic.name}\n📌 ${clinic.city}، العراق\n📞 ${clinic.phone}\n📧 ${clinic.email}\n\n🗺️ رابط الخريطة:\n${mapLink}\n\nيمكنك الوصول إلينا بسهولة عبر الخريطة أعلاه.`,
        actions: [
          { label: '🕐 ساعات العمل', query: 'ساعات العمل' },
          { label: '📞 تواصل معنا', query: 'تواصل' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- الخدمات والأسعار ---
    if (
      text.includes('خدم') || text.includes('سعر') || text.includes('أسعار') ||
      text.includes('تكلفة') || text.includes('كم') || text.includes('كلفة') ||
      lower.includes('service') || lower.includes('price') || lower.includes('cost')
    ) {
      const servicesList = services
        .filter(s => s.isActive)
        .map(s => `• ${s.name}: ${s.priceRange} (${s.duration} دقيقة)`)
        .join('\n');

      return {
        text: `💰 خدماتنا المتاحة مع الأسعار:\n\n${servicesList}\n\n💡 الأسعار تقريبية وقد تختلف حسب الحالة. يمكنك حجز أي خدمة من صفحة الحجز.`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '👨‍⚕️ الأطباء', query: 'الأطباء' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- الأطباء ---
    if (
      text.includes('طبيب') || text.includes('أطباء') || text.includes('دكتور') ||
      text.includes('دكتورة') || text.includes('فريق') || text.includes('تفاصيل الأطباء') ||
      lower.includes('doctor') || lower.includes('physician')
    ) {
      const docDetails = doctors.slice(0, 6).map(d => {
        const status = d.status === 'available' ? '🟢 متاح' : d.status === 'busy' ? '🟡 مشغول' : '🔴 غير متاح';
        const subs = d.subSpecialties?.slice(0, 2).join('، ') || '';
        return `• ${d.name}\n  ${d.specialty}${subs ? ` — ${subs}` : ''}\n  ⭐ ${d.ratingAvg} (${d.ratingCount} تقييم) | ${status}`;
      }).join('\n\n');

      return {
        text: `👨‍⚕️ الفريق الطبي:\n\n${docDetails}\n\nإجمالي ${doctors.length} أطباء في خدمتكم.`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '💰 الأسعار', query: 'الخدمات والأسعار' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- ساعات العمل ---
    if (
      text.includes('ساعات') || text.includes('وقت') || text.includes('دوام') ||
      text.includes('مفتوح') || text.includes('مغلق') || text.includes('أوقات') ||
      lower.includes('hours') || lower.includes('open') || lower.includes('close') ||
      lower.includes('time')
    ) {
      const hoursList = defaultWorkingHours.map(h => `• ${h.day}: ${h.hours}`).join('\n');
      return {
        text: `🕐 ساعات العمل:\n\n${hoursList}\n\n📞 للاستفسار عن أوقات محددة: ${clinic.phone}`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '📍 الموقع', query: 'موقع العيادة' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- حالة الحجز ---
    if (
      text.includes('حالة') || text.includes('حجزي') || text.includes('رقم المرجع') ||
      text.includes('تأكيد') || text.includes('CL-') || text.includes('cl-') ||
      lower.includes('status') || lower.includes('booking') || lower.includes('reference')
    ) {
      // Check if user entered a reference number
      const refMatch = text.match(/CL-[\w-]+/i);
      if (refMatch) {
        return {
          text: `🔍 للاستعلام عن حجز برقم المرجع:\n\n📋 الرقم: ${refMatch[0]}\n\nيمكنك التحقق من حالة حجزك عبر صفحة "تحقق من حجزك" في موقع العيادة. ستجد هناك تفاصيل الموعد والطبيب والحالة الحالية.\n\n💡 أو تواصل مباشرة مع الاستقبال: ${clinic.phone}`,
          actions: [
            { label: '📞 اتصال بالعيادة', query: 'تواصل' },
            { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
          ],
        };
      }

      return {
        text: `🔍 للتحقق من حالة حجزك:\n\n1️⃣ أدخل رقم المرجع (مثل: CL-20241220-001)\n2️⃣ أو استخدم صفحة "تحقق من حجزك" في موقع العيادة\n3️⃣ أو تواصل مع الاستقبال: ${clinic.phone}\n\n💡 رقم المرجع موجود في رسالة التأكيد أو إيصال الحجز.`,
        actions: [
          { label: '📞 اتصال بالعيادة', query: 'تواصل' },
          { label: '📅 حجز جديد', query: 'المواعيد المتاحة' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- تواصل ---
    if (
      text.includes('تواصل') || text.includes('اتصال') || text.includes('رقم') ||
      text.includes('هاتف') || text.includes('واتساب') || text.includes('ايميل') ||
      lower.includes('contact') || lower.includes('phone') || lower.includes('whatsapp') ||
      lower.includes('call')
    ) {
      const waLink = socialLinks?.whatsapp || `https://wa.me/${clinic.phone.replace('+', '')}`;
      return {
        text: `📞 طرق التواصل مع ${clinic.name}:\n\n📱 هاتف: ${clinic.phone}\n💬 واتساب: ${waLink}\n📧 بريد: ${clinic.email}\n📍 الموقع: ${clinic.city}، العراق\n\nفريق الاستقبال متاح خلال ساعات العمل للرد على استفساراتكم.`,
        actions: [
          { label: '📍 الموقع على الخريطة', query: 'موقع العيادة' },
          { label: '🕐 ساعات العمل', query: 'ساعات العمل' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- إلغاء / تأجيل ---
    if (
      text.includes('إلغاء') || text.includes('الغاء') || text.includes('تأجيل') ||
      text.includes('تاجيل') || text.includes('تغيير موعد') ||
      lower.includes('cancel') || lower.includes('reschedule')
    ) {
      return {
        text: `📋 لإلغاء أو تأجيل موعدك:\n\n1️⃣ تواصل مع الاستقبال: ${clinic.phone}\n2️⃣ أو أرسل رقم المرجع عبر واتساب\n3️⃣ يُفضل إبلاغنا قبل 24 ساعة من الموعد\n\n⚠️ الإلغاء في نفس اليوم قد لا يكون متاحًا في بعض الحالات.`,
        actions: [
          { label: '📞 تواصل مع الاستقبال', query: 'تواصل' },
          { label: '📅 حجز موعد جديد', query: 'المواعيد المتاحة' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- تأمين ---
    if (
      text.includes('تأمين') || text.includes('ضمان') || text.includes('بطاقة تأمين') ||
      lower.includes('insurance')
    ) {
      return {
        text: `🏥 بخصوص التأمين الصحي:\n\nالعيادة تتعامل مع عدة شركات تأمين. للتأكد من قبول بطاقتك:\n\n1️⃣ تواصل مع الاستقبال قبل الزيارة\n2️⃣ أحضر بطاقة التأمين ساري المفعول\n3️⃣ بعض الخدمات قد تتطلب موافقة مسبقة\n\n📞 للاستفسار: ${clinic.phone}`,
        actions: [
          { label: '💰 الأسعار', query: 'الخدمات والأسعار' },
          { label: '📞 اتصال', query: 'تواصل' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- شكر / وداع ---
    if (
      text.includes('شكر') || text.includes('ممنون') || text.includes('مشكور') ||
      text.includes('جزاك') || lower.includes('thank') || lower.includes('bye')
    ) {
      return {
        text: `العفو! سعيد بمساعدتك 😊\n\nلا تتردد في السؤال إذا احتجت أي شيء آخر. نتمنى لك الصحة والعافية! 🌿`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- رجوع / القائمة الرئيسية ---
    if (
      text.includes('رجوع') || text.includes('القائمة') || text.includes('رئيسية') ||
      text.includes('بداية') || lower.includes('menu') || lower.includes('start')
    ) {
      return {
        text: `كيف يمكنني مساعدتك؟ اختر من الخيارات أدناه:`,
        actions: [
          { label: '📅 المواعيد المتاحة', query: 'المواعيد المتاحة' },
          { label: '📍 موقع العيادة', query: 'موقع العيادة' },
          { label: '💰 الخدمات والأسعار', query: 'الخدمات والأسعار' },
          { label: '👨‍⚕️ الأطباء', query: 'الأطباء' },
          { label: '🕐 ساعات العمل', query: 'ساعات العمل' },
          { label: '🔍 حالة حجزي', query: 'حالة حجزي' },
        ],
      };
    }

    // --- تخصص معين (ابحث في أسماء الأطباء أو التخصصات) ---
    const matchedDoctor = doctors.find(d =>
      text.includes(d.name) || text.includes(d.name.replace('د. ', ''))
    );
    if (matchedDoctor) {
      const subs = matchedDoctor.subSpecialties?.join('، ') || 'غير محدد';
      const certs = matchedDoctor.certifications?.slice(0, 3).map(c => `  • ${c}`).join('\n') || '  غير محدد';
      const status = matchedDoctor.status === 'available' ? '🟢 متاح للحجز' : '🟡 مشغول حاليًا';
      const scheduleInfo = matchedDoctor.schedule
        ?.filter(s => s.isActive)
        .slice(0, 5)
        .map(s => `  • ${DAYS_AR[s.day]}: ${s.startTime} - ${s.endTime}`)
        .join('\n') || '  تواصل مع الاستقبال';

      return {
        text: `👨‍⚕️ ${matchedDoctor.name}\n\n📋 التخصص: ${matchedDoctor.specialty}\n🔬 التخصصات الفرعية: ${subs}\n⭐ التقييم: ${matchedDoctor.ratingAvg}/5 (${matchedDoctor.ratingCount} تقييم)\n${status}\n\n📜 المؤهلات:\n${certs}\n\n🕐 أوقات العمل:\n${scheduleInfo}`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '👨‍⚕️ باقي الأطباء', query: 'الأطباء' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- تخصص فرعي ---
    const matchedSpecialty = doctors.find(d =>
      d.subSpecialties?.some(s => text.includes(s))
    );
    if (matchedSpecialty) {
      const matchedSub = matchedSpecialty.subSpecialties?.find(s => text.includes(s));
      const relatedDocs = doctors.filter(d => d.subSpecialties?.includes(matchedSub || ''));
      const docList = relatedDocs.map(d => `• ${d.name} — ${d.specialty} (⭐ ${d.ratingAvg})`).join('\n');

      return {
        text: `🔬 أطباء متخصصون في "${matchedSub}":\n\n${docList}\n\nيمكنك حجز موعد مع أي منهم عبر صفحة الحجز.`,
        actions: [
          { label: '📅 حجز موعد', query: 'المواعيد المتاحة' },
          { label: '💰 الأسعار', query: 'الخدمات والأسعار' },
          { label: '🏠 القائمة الرئيسية', query: 'رجوع' },
        ],
      };
    }

    // --- Default response ---
    return {
      text: `عذرًا، لم أفهم سؤالك بالتحديد. 🤔\n\nيمكنني مساعدتك في:\n• المواعيد المتاحة والحجز\n• موقع العيادة والعنوان\n• الخدمات والأسعار\n• معلومات الأطباء\n• ساعات العمل\n• حالة الحجز\n\n💡 جرّب كتابة سؤالك بطريقة أخرى أو اختر من الأزرار أدناه.`,
      actions: [
        { label: '📅 المواعيد', query: 'المواعيد المتاحة' },
        { label: '📍 الموقع', query: 'موقع العيادة' },
        { label: '💰 الخدمات', query: 'الخدمات والأسعار' },
        { label: '📞 تواصل', query: 'تواصل' },
      ],
    };
  };

  const handleSend = (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText) return;

    // Add user message
    const userMsg: Message = {
      id: generateId(),
      text: messageText,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate bot thinking delay
    setTimeout(() => {
      const response = processMessage(messageText);
      const botMsg: Message = {
        id: generateId(),
        text: response.text,
        sender: 'bot',
        timestamp: new Date(),
        actions: response.actions,
      };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 600 + Math.random() * 400);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 left-6 z-50 size-14 rounded-full bg-gradient-to-br from-[#1E88E5] to-[#1565C0] shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center group"
          aria-label="فتح المحادثة"
        >
          <MessageCircle className="size-6 text-white group-hover:scale-110 transition-transform" />
          {/* Pulse indicator */}
          <span className="absolute -top-1 -right-1 size-4 bg-green-500 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 left-6 z-50 w-[360px] max-w-[calc(100vw-48px)] h-[520px] max-h-[calc(100vh-100px)] rounded-2xl border bg-card shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="shrink-0 p-4 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-white/20 flex items-center justify-center">
                  <Bot className="size-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">مساعد {clinic.name}</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-[11px] text-white/80">متصل الآن</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="size-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin" dir="rtl">
            {messages.map(msg => (
              <div key={msg.id} className={`flex gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                {/* Avatar */}
                <div className={`size-7 rounded-full flex items-center justify-center shrink-0 ${
                  msg.sender === 'bot'
                    ? 'bg-blue-100 dark:bg-blue-900/30'
                    : 'bg-green-100 dark:bg-green-900/30'
                }`}>
                  {msg.sender === 'bot' ? (
                    <Bot className="size-3.5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <User className="size-3.5 text-green-600 dark:text-green-400" />
                  )}
                </div>

                {/* Bubble */}
                <div className={`max-w-[80%] space-y-2 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-line ${
                    msg.sender === 'bot'
                      ? 'bg-muted rounded-tr-sm text-foreground'
                      : 'bg-gradient-to-l from-[#1E88E5] to-[#1565C0] text-white rounded-tl-sm'
                  }`}>
                    {msg.text}
                  </div>

                  {/* Quick Actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.actions.map((action, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSend(action.query)}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Timestamp */}
                  <span className="text-[10px] text-muted-foreground px-1">
                    {msg.timestamp.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-2">
                <div className="size-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                  <Bot className="size-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="bg-muted px-4 py-3 rounded-2xl rounded-tr-sm">
                  <div className="flex items-center gap-1">
                    <span className="size-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="size-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="size-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="shrink-0 p-3 border-t bg-background/80 backdrop-blur-sm" dir="rtl">
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="اكتب رسالتك..."
                className="flex-1 h-10 rounded-xl text-sm border-muted-foreground/20"
              />
              <Button
                size="icon"
                onClick={() => handleSend()}
                disabled={!input.trim() || isTyping}
                className="size-10 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#1565C0] hover:opacity-90 shrink-0"
              >
                <Send className="size-4 rotate-180" />
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              مساعد آلي • للاستفسارات العاجلة اتصل: {clinic.phone}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
