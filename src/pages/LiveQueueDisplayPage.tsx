import { useState, useEffect, useRef, useCallback } from 'react';
import { Monitor, Clock, Users, AlertCircle, Volume2, VolumeX, Stethoscope, Megaphone, Timer, Snowflake } from 'lucide-react';
import { clinicService } from '@/lib/clinicService';

interface QueueEntry {
  id: string;
  patient_name: string;
  reference_number: string;
  daily_sequence: number;
  doctor_name: string;
  room_number: string;
  status: 'waiting' | 'called' | 'in_consultation' | 'completed' | 'skipped';
  called_at: string | null;
  created_at: string;
}

interface WindowWithLegacyAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

const PATIENTS_PER_PAGE = 5;
const PAGE_FLIP_INTERVAL = 8000;

function playNotificationSound() {
  try {
    const AudioContextCtor = window.AudioContext || (window as WindowWithLegacyAudio).webkitAudioContext;
    if (!AudioContextCtor) return;
    const audioCtx = new AudioContextCtor();
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.setValueAtTime(783.99, now + 0.15);
    gain1.gain.setValueAtTime(0.4, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);

    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(987.77, now + 0.35);
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.5, now + 0.35);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(now + 0.35);
    osc2.stop(now + 0.7);

    const osc3 = audioCtx.createOscillator();
    const gain3 = audioCtx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(1174.66, now + 0.75);
    gain3.gain.setValueAtTime(0, now);
    gain3.gain.setValueAtTime(0.45, now + 0.75);
    gain3.gain.exponentialRampToValueAtTime(0.01, now + 1.3);
    osc3.connect(gain3);
    gain3.connect(audioCtx.destination);
    osc3.start(now + 0.75);
    osc3.stop(now + 1.3);

    setTimeout(() => audioCtx.close(), 2000);
  } catch (err) {
    console.error('Audio playback failed:', err);
  }
}

export default function LiveQueueDisplayPage() {
  const clinicId = clinicService.getActiveClinicId() || 'clinic-001';
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [isMuted, setIsMuted] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const prevCalledIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoad = useRef(true);
  const [flashActive, setFlashActive] = useState(false);
  const [newCalledIds, setNewCalledIds] = useState<Set<string>>(new Set());
  const frozenQueueRef = useRef<QueueEntry[]>([]);

  // Pagination state for waiting list only
  const [currentPage, setCurrentPage] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const pageTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check freeze state from MySQL queue_display_settings
  useEffect(() => {
    const checkFrozen = async () => {
      const settings = await clinicService.getQueueDisplaySettings(clinicId).catch((): null => null);
      setIsFrozen(!!settings?.isFrozen);
    };
    checkFrozen();
    const interval = setInterval(checkFrozen, 2000);
    return () => clearInterval(interval);
  }, [clinicId]);

  const checkForNewCalled = useCallback((newQueue: QueueEntry[]) => {
    const currentCalledIds = new Set(
      newQueue.filter(q => q.status === 'called').map(q => q.id)
    );

    if (isFirstLoad.current) {
      prevCalledIdsRef.current = currentCalledIds;
      isFirstLoad.current = false;
      return;
    }

    let hasNewCalled = false;
    const newIds = new Set<string>();
    currentCalledIds.forEach(id => {
      if (!prevCalledIdsRef.current.has(id)) {
        hasNewCalled = true;
        newIds.add(id);
      }
    });

    if (hasNewCalled) {
      setNewCalledIds(newIds);
      setFlashActive(true);
      setTimeout(() => setFlashActive(false), 1800);
      setTimeout(() => setNewCalledIds(new Set()), 3000);

      if (!isMuted) {
        playNotificationSound();
      }
      setCurrentPage(0);
    }

    prevCalledIdsRef.current = currentCalledIds;
  }, [isMuted]);

  const fetchQueue = useCallback(async () => {
    // If frozen, don't update the displayed queue
    if (isFrozen) return;

    try {
      const newData = await clinicService.getLiveQueue(clinicId, true);
      checkForNewCalled(newData);
      setQueue(newData);
      frozenQueueRef.current = newData;
      setError('');
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Network error:', err);
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  }, [checkForNewCalled, clinicId, isFrozen]);

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(fetchQueue, 5000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Separate entries by status
  const calledEntries = queue.filter(q => q.status === 'called');
  const inConsultation = queue.filter(q => q.status === 'in_consultation');
  const waitingEntries = queue.filter(q => q.status === 'waiting');

  // Pagination only for waiting list
  const totalWaitingPages = Math.max(1, Math.ceil(waitingEntries.length / PATIENTS_PER_PAGE));
  const currentWaitingPage = waitingEntries.slice(
    currentPage * PATIENTS_PER_PAGE,
    (currentPage + 1) * PATIENTS_PER_PAGE
  );

  // Auto page-flip for waiting
  useEffect(() => {
    if (totalWaitingPages <= 1) {
      if (pageTimerRef.current) clearInterval(pageTimerRef.current);
      return;
    }

    pageTimerRef.current = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentPage(prev => (prev + 1) % totalWaitingPages);
        setIsTransitioning(false);
      }, 500);
    }, PAGE_FLIP_INTERVAL);

    return () => {
      if (pageTimerRef.current) clearInterval(pageTimerRef.current);
    };
  }, [totalWaitingPages]);

  useEffect(() => {
    if (currentPage >= totalWaitingPages) setCurrentPage(0);
  }, [totalWaitingPages, currentPage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="size-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-white text-xl">جارِ تحميل شاشة الحجوزات...</p>
        </div>
      </div>
    );
  }

  const totalActive = calledEntries.length + inConsultation.length + waitingEntries.length;

  return (
    <div className="min-h-screen bg-gray-950 text-white overflow-hidden select-none relative" dir="rtl">
      {/* Flash Overlay */}
      {flashActive && (
        <div className="fixed inset-0 z-50 pointer-events-none animate-flash-overlay" />
      )}

      {/* Frozen Overlay */}
      {isFrozen && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-cyan-500/20 border border-cyan-400/50 backdrop-blur-sm flex items-center gap-2">
          <Snowflake className="size-4 text-cyan-300 animate-pulse" />
          <span className="text-sm text-cyan-200 font-medium">العرض مجمّد من لوحة التحكم</span>
        </div>
      )}

      {/* Header Bar */}
      <header className="bg-gradient-to-l from-blue-900 to-blue-950 border-b border-blue-800/50 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="size-11 rounded-xl bg-blue-600/30 flex items-center justify-center border border-blue-500/30">
              <Monitor className="size-5 text-blue-300" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">عيادات دجلة الطبية</h1>
              <p className="text-xs text-blue-300/80">شاشة متابعة الحجوزات اللحظية</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                isMuted
                  ? 'bg-red-900/40 border-red-700/40 hover:bg-red-900/60'
                  : 'bg-green-900/40 border-green-700/40 hover:bg-green-900/60'
              }`}
            >
              {isMuted ? <VolumeX className="size-4 text-red-400" /> : <Volume2 className="size-4 text-green-400" />}
              <span className={`text-xs font-medium ${isMuted ? 'text-red-300' : 'text-green-300'}`}>
                {isMuted ? 'صامت' : 'صوت'}
              </span>
            </button>

            {/* Stats */}
            <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-blue-800/40 border border-blue-700/30">
              <div className="flex items-center gap-1.5">
                <Megaphone className="size-3.5 text-amber-400" />
                <span className="text-xs text-amber-200 font-bold">{calledEntries.length}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Stethoscope className="size-3.5 text-green-400" />
                <span className="text-xs text-green-200 font-bold">{inConsultation.length}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Timer className="size-3.5 text-blue-400" />
                <span className="text-xs text-blue-200 font-bold">{waitingEntries.length}</span>
              </div>
            </div>

            {/* Clock */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-800/40 border border-blue-700/30">
              <Clock className="size-4 text-blue-300" />
              <span className="text-lg font-bold tabular-nums text-white" dir="ltr">
                {currentTime.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-900/50 border-b border-red-700/50 px-6 py-2.5 flex items-center gap-2">
          <AlertCircle className="size-4 text-red-400" />
          <span className="text-sm text-red-200">{error}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="p-5 h-[calc(100vh-120px)] flex flex-col gap-4">
        {totalActive > 0 ? (
          <>
            {/* Section: Called Now */}
            {calledEntries.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <div className="size-3 rounded-full bg-amber-400 animate-pulse" />
                  <h2 className="text-base font-bold text-amber-300 uppercase tracking-wide">يُرجى التوجه الآن</h2>
                  <div className="flex-1 h-px bg-amber-500/30" />
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {calledEntries.map(entry => (
                    <CalledCard key={entry.id} entry={entry} isNew={newCalledIds.has(entry.id)} />
                  ))}
                </div>
              </section>
            )}

            {/* Section: In Consultation */}
            {inConsultation.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <div className="size-3 rounded-full bg-green-500" />
                  <h2 className="text-base font-bold text-green-300 uppercase tracking-wide">في العيادة</h2>
                  <div className="flex-1 h-px bg-green-500/30" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {inConsultation.map(entry => (
                    <InConsultCard key={entry.id} entry={entry} />
                  ))}
                </div>
              </section>
            )}

            {/* Section: Waiting Queue */}
            {waitingEntries.length > 0 && (
              <section className="flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <div className="size-3 rounded-full bg-blue-500" />
                  <h2 className="text-base font-bold text-blue-300 uppercase tracking-wide">
                    قائمة الانتظار
                    <span className="text-sm text-blue-400/60 font-normal mr-2">({waitingEntries.length} مريض)</span>
                  </h2>
                  <div className="flex-1 h-px bg-blue-500/30" />
                  {totalWaitingPages > 1 && (
                    <span className="text-xs text-blue-400/50">{currentPage + 1}/{totalWaitingPages}</span>
                  )}
                </div>
                <div className={`flex-1 transition-all duration-400 ${isTransitioning ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
                  <div className="grid grid-cols-1 gap-2">
                    {currentWaitingPage.map((entry, idx) => (
                      <WaitingCard
                        key={entry.id}
                        entry={entry}
                        position={currentPage * PATIENTS_PER_PAGE + idx + 1}
                      />
                    ))}
                  </div>
                </div>

                {/* Page Indicators */}
                {totalWaitingPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-3">
                    {Array.from({ length: totalWaitingPages }).map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentPage(idx)}
                        className={`transition-all duration-300 rounded-full ${
                          idx === currentPage
                            ? 'w-6 h-2 bg-blue-400'
                            : 'w-2 h-2 bg-blue-800/60 hover:bg-blue-700/60'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center flex-1">
            <div className="text-center space-y-4">
              <div className="size-24 rounded-full bg-blue-900/30 border border-blue-700/30 flex items-center justify-center mx-auto">
                <Users className="size-12 text-blue-500/50" />
              </div>
              <h3 className="text-2xl font-bold text-gray-400">لا توجد حجوزات حاليًا</h3>
              <p className="text-gray-500">ستظهر الحجوزات هنا فور إضافتها من لوحة التحكم</p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 inset-x-0 bg-blue-950/90 border-t border-blue-800/50 px-6 py-2 backdrop-blur-sm">
        <div className="flex items-center justify-between text-xs text-blue-400/70">
          <div className="flex items-center gap-2">
            {isFrozen ? (
              <>
                <Snowflake className="size-3 text-cyan-400 animate-pulse" />
                <span className="text-cyan-300">مجمّد — لا يتم التحديث</span>
              </>
            ) : (
              <>
                <span className="size-2 rounded-full bg-green-400 animate-pulse" />
                <span>متصل — تحديث تلقائي كل 5 ثوانٍ</span>
              </>
            )}
            {totalWaitingPages > 1 && !isFrozen && (
              <span className="mr-3 text-blue-300/50">• تقليب تلقائي كل 8 ثوانٍ</span>
            )}
          </div>
          <span>آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        </div>
      </footer>
    </div>
  );
}

/* Called Card */
function CalledCard({ entry, isNew }: { entry: QueueEntry; isNew: boolean }) {
  return (
    <div
      className={`relative rounded-2xl border-2 p-5 flex items-center gap-5 transition-all duration-500
        border-amber-400/70 bg-gradient-to-l from-amber-900/50 to-amber-950/70
        ${isNew ? 'animate-called-card scale-[1.01] shadow-2xl shadow-amber-500/40 z-10' : 'animate-pulse-slow'}
      `}
    >
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-l from-amber-400 to-orange-400 rounded-t-2xl animate-pulse" />

      <div className="size-16 rounded-2xl bg-amber-500/25 border-2 border-amber-400/60 flex items-center justify-center shrink-0">
        <span className="text-3xl font-black text-amber-200">{entry.daily_sequence}</span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-2xl font-black text-amber-100 truncate">{entry.patient_name}</p>
        <div className="flex items-center gap-3 mt-1.5">
          <span className="text-sm text-amber-300/70 font-mono">{entry.reference_number}</span>
          <span className="text-amber-500/50">•</span>
          <span className="text-sm text-amber-200/80">د. {entry.doctor_name}</span>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40">
          <span className="text-xs text-amber-300/70 block text-center">الحالة</span>
          <span className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
            <Megaphone className="size-3.5" />
            يُرجى التوجه
          </span>
        </div>
        <div className="px-5 py-3 rounded-xl bg-amber-500/25 border-2 border-amber-400/50 text-center">
          <span className="text-[10px] text-amber-300/70 block">باب</span>
          <span className="text-4xl font-black text-amber-200">{entry.room_number}</span>
        </div>
      </div>
    </div>
  );
}

/* In Consultation Card */
function InConsultCard({ entry }: { entry: QueueEntry }) {
  return (
    <div className="rounded-xl border border-green-600/40 bg-gradient-to-l from-green-900/30 to-green-950/50 p-4 flex items-center gap-3">
      <div className="size-10 rounded-xl bg-green-500/20 border border-green-500/40 flex items-center justify-center shrink-0">
        <span className="text-lg font-bold text-green-300">{entry.daily_sequence}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-green-100 truncate">{entry.patient_name}</p>
        <p className="text-xs text-green-300/60 mt-0.5">د. {entry.doctor_name}</p>
      </div>
      <div className="flex flex-col items-center shrink-0">
        <span className="text-[10px] text-green-300/50">باب</span>
        <span className="text-xl font-bold text-green-200">{entry.room_number}</span>
      </div>
    </div>
  );
}

/* Waiting Card */
function WaitingCard({ entry, position }: { entry: QueueEntry; position: number }) {
  return (
    <div className="rounded-xl border border-blue-700/30 bg-blue-900/20 p-3.5 flex items-center gap-4 hover:bg-blue-900/30 transition-colors">
      <div className="size-9 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
        <span className="text-base font-bold text-blue-300">{position}</span>
      </div>

      <div className="size-8 rounded-lg bg-blue-800/50 flex items-center justify-center shrink-0">
        <span className="text-xs font-bold text-blue-400 tabular-nums">#{entry.daily_sequence}</span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-base font-semibold text-blue-100 truncate">{entry.patient_name}</p>
        <p className="text-xs text-blue-400/60 mt-0.5">{entry.reference_number}</p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-xs text-blue-300/70">د. {entry.doctor_name}</p>
        <p className="text-[10px] text-blue-400/40 mt-0.5">باب {entry.room_number}</p>
      </div>
    </div>
  );
}
