import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type DbAppointment, type DbDoctor, type LiveQueueEntry } from '@/lib/clinicService';
import { STATUS_CONFIG } from './status';
import type { QueueEntry, QueueStatus } from './types';

export function useQueueManagement() {
  const { toast } = useToast();
    const clinicId = clinicService.getActiveClinicId() || 'clinic-001';
    const [queue, setQueue] = useState<QueueEntry[]>([]);
    const [doctors, setDoctors] = useState<DbDoctor[]>([]);
    const [appointments, setAppointments] = useState<DbAppointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [isLive, setIsLive] = useState(true);
    const [lastUpdate, setLastUpdate] = useState(new Date());
    const [filter, setFilter] = useState<'active' | QueueStatus>('active');
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Display control
    const [displayFrozen, setDisplayFrozen] = useState(false);

    // Add new patient form
    const [showAddForm, setShowAddForm] = useState(false);
    const [newPatient, setNewPatient] = useState({ name: '', doctor: '', room: '1', notes: '' });
    const [resetLoading, setResetLoading] = useState(false);
    const [archivedCount, setArchivedCount] = useState<number | null>(null);

    // Add from appointments
    const [showFromBooking, setShowFromBooking] = useState(false);
    const [bookingSearch, setBookingSearch] = useState('');

    // Edit patient
    const [editingEntry, setEditingEntry] = useState<QueueEntry | null>(null);
    const [editName, setEditName] = useState('');
    const [editDoctor, setEditDoctor] = useState('');
    const [editRoom, setEditRoom] = useState('');
    const [editNotes, setEditNotes] = useState('');

    // Display freeze state saved in MySQL
    useEffect(() => {
      clinicService.getQueueDisplaySettings(clinicId)
        .then(settings => setDisplayFrozen(settings.isFrozen))
        .catch(error => console.error('Failed to load queue display settings:', error));
    }, [clinicId]);

    const toggleDisplayFreeze = async () => {
      const newState = !displayFrozen;
      setDisplayFrozen(newState);
      await clinicService.updateQueueDisplaySettings(clinicId, { isFrozen: newState });
      toast({
        title: newState ? 'تم تجميد الشاشة' : 'تم تشغيل الشاشة',
        description: newState ? 'تم حفظ حالة التجميد في MySQL' : 'تم تشغيل شاشة البث وحفظ الحالة في MySQL',
      });
    };

    const fetchQueue = useCallback(async () => {
      try {
        const data = await clinicService.getLiveQueue(clinicId, false);
        setQueue(data || []);
        setLastUpdate(new Date());
      } catch (err) {
        console.error('Network error:', err);
      } finally {
        setLoading(false);
      }
    }, [clinicId]);

    useEffect(() => {
      Promise.all([
        clinicService.getDoctors(clinicId),
        clinicService.getAppointments(clinicId),
      ]).then(([dbDoctors, dbAppointments]) => {
        setDoctors(dbDoctors);
        setAppointments(dbAppointments);
      }).catch((error: unknown) => console.error('Failed to load queue related data from MySQL:', error));
    }, [clinicId]);

    // Auto-reset check on first load
    useEffect(() => {
      const checkAndReset = async () => {
        const today = new Date().toDateString();
        const displaySettings = await clinicService.getQueueDisplaySettings(clinicId).catch((): null => null);
        const lastReset = displaySettings?.displayTitle?.startsWith('last-reset:') ? displaySettings.displayTitle.replace('last-reset:', '') : '';
        if (lastReset !== today) {
          try {
            const data = await clinicService.resetDailyQueue(clinicId);
            if (data > 0) {
              console.log(`[Auto-Reset] أُرشف ${data} سجل من اليوم السابق`);
              setArchivedCount(data);
              setTimeout(() => setArchivedCount(null), 5000);
            }
            await clinicService.updateQueueDisplaySettings(clinicId, { displayTitle: `last-reset:${today}` }).catch((): undefined => undefined);
          } catch (err) {
            console.error('Auto-reset error:', err);
          }
        }
      };
      checkAndReset();
    }, [clinicId]);

    // Poll every 5 seconds when live
    useEffect(() => {
      fetchQueue();
      if (!isLive) return;
      const interval = setInterval(fetchQueue, 5000);
      return () => clearInterval(interval);
    }, [isLive, fetchQueue]);

    // Update status in DB
    const updateStatus = async (entry: QueueEntry, newStatus: QueueStatus) => {
      setActionLoading(entry.id);
      try {
        const updates: Partial<LiveQueueEntry> = { status: newStatus };
        if (newStatus === 'called') {
          updates.called_at = new Date().toISOString();
        }
        if (newStatus === 'in_consultation') {
          updates.entered_at = new Date().toISOString();
        }

        await clinicService.updateQueueEntry(entry.id, updates);

        setQueue(prev => prev.map(q =>
          q.id === entry.id ? { ...q, ...updates } as QueueEntry : q
        ));

        const messages: Record<QueueStatus, string> = {
          called: `🔔 تم مناداة ${entry.patient_name} — يظهر الآن على الشاشة — باب ${entry.room_number}`,
          in_consultation: `${entry.patient_name} دخل العيادة`,
          completed: `✓ تم إنهاء ${entry.patient_name}`,
          skipped: `تم تجاوز ${entry.patient_name}`,
          waiting: `${entry.patient_name} عاد للانتظار`,
        };

        toast({ title: STATUS_CONFIG[newStatus].label, description: messages[newStatus] });
      } finally {
        setActionLoading(null);
      }
    };

    // Call next waiting patient
    const callNext = async () => {
      const nextWaiting = queue
        .filter(q => q.status === 'waiting')
        .sort((a, b) => {
          if (a.priority !== b.priority) return b.priority - a.priority;
          return a.daily_sequence - b.daily_sequence;
        })[0];

      if (!nextWaiting) {
        toast({ title: 'لا يوجد مرضى', description: 'لا يوجد مرضى بالانتظار' });
        return;
      }

      await updateStatus(nextWaiting, 'called');
    };

    // Move back to waiting
    const returnToWaiting = async (entry: QueueEntry) => {
      await updateStatus(entry, 'waiting');
    };

    // Priority change
    const changePriority = async (entry: QueueEntry, direction: 'up' | 'down') => {
      const waitingList = queue
        .filter(q => q.status === 'waiting')
        .sort((a, b) => a.daily_sequence - b.daily_sequence);

      const idx = waitingList.findIndex(q => q.id === entry.id);
      if (idx === -1) return;

      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= waitingList.length) return;

      const current = waitingList[idx];
      const swap = waitingList[swapIdx];

      setActionLoading(entry.id);
      try {
        // Swap daily_sequence values
        await Promise.all([
          clinicService.updateQueueEntry(current.id, { daily_sequence: swap.daily_sequence }),
          clinicService.updateQueueEntry(swap.id, { daily_sequence: current.daily_sequence }),
        ]);

        setQueue(prev => prev.map(q => {
          if (q.id === current.id) return { ...q, daily_sequence: swap.daily_sequence };
          if (q.id === swap.id) return { ...q, daily_sequence: current.daily_sequence };
          return q;
        }));

        toast({ title: 'تم تغيير الترتيب' });
      } finally {
        setActionLoading(null);
      }
    };

    // Add new patient
    const addPatient = async () => {
      if (!newPatient.name || !newPatient.doctor) {
        toast({ title: 'خطأ', description: 'أدخل اسم المريض والطبيب', variant: 'destructive' });
        return;
      }

      const maxSeq = queue.length > 0 ? Math.max(...queue.map(q => q.daily_sequence)) : 0;
      const newSeq = maxSeq + 1;
      const refNum = `CL-${String(newSeq).padStart(3, '0')}`;

      setActionLoading('add');
      try {
        const data = await clinicService.addQueueEntry({
          patient_name: newPatient.name,
          reference_number: refNum,
          doctor_name: newPatient.doctor,
          room_number: newPatient.room || '1',
          status: 'waiting',
          clinic_id: clinicId,
          notes: newPatient.notes || null,
        });

        setQueue(prev => [...prev, data]);
        setNewPatient({ name: '', doctor: '', room: '1', notes: '' });
        setShowAddForm(false);
        toast({ title: 'تمت الإضافة', description: `${newPatient.name} — #${newSeq} — يظهر على الشاشة مباشرة` });
      } finally {
        setActionLoading(null);
      }
    };

    // Add from existing appointment
    const addFromBooking = async (patientName: string, doctorName: string, refNumber: string) => {
      const alreadyInQueue = queue.find(q =>
        q.patient_name === patientName && q.status !== 'completed' && q.status !== 'skipped'
      );
      if (alreadyInQueue) {
        toast({ title: 'موجود بالفعل', description: `${patientName} موجود في الطابور`, variant: 'destructive' });
        return;
      }

      const maxSeq = queue.length > 0 ? Math.max(...queue.map(q => q.daily_sequence)) : 0;
      const newSeq = maxSeq + 1;

      setActionLoading('add-booking');
      try {
        const data = await clinicService.addQueueEntry({
          patient_name: patientName,
          reference_number: refNumber || `CL-${String(newSeq).padStart(3, '0')}`,
          doctor_name: doctorName,
          room_number: '1',
          status: 'waiting',
          clinic_id: clinicId,
          notes: `من المواعيد: ${refNumber}`,
        });

        setQueue(prev => [...prev, data]);
        toast({ title: 'تم إضافته للطابور', description: `${patientName} — #${newSeq} — سيظهر على شاشة البث` });
      } finally {
        setActionLoading(null);
      }
    };

    // Edit patient
    const handleEditSave = async () => {
      if (!editingEntry) return;
      setActionLoading(editingEntry.id);
      try {
        await clinicService.updateQueueEntry(editingEntry.id, {
          patient_name: editName || editingEntry.patient_name,
          doctor_name: editDoctor || editingEntry.doctor_name,
          room_number: editRoom || editingEntry.room_number,
          notes: editNotes || null,
        });

        setQueue(prev => prev.map(q =>
          q.id === editingEntry.id ? {
            ...q,
            patient_name: editName || q.patient_name,
            doctor_name: editDoctor || q.doctor_name,
            room_number: editRoom || q.room_number,
            notes: editNotes || null,
          } : q
        ));
        toast({ title: 'تم التعديل' });
        setEditingEntry(null);
      } finally {
        setActionLoading(null);
      }
    };

    // Manual daily reset
    const manualReset = async () => {
      setResetLoading(true);
      try {
        const data = await clinicService.resetDailyQueue(clinicId);
        await clinicService.updateQueueDisplaySettings(clinicId, { displayTitle: `last-reset:${new Date().toDateString()}` }).catch((): undefined => undefined);
        if (data > 0) {
          toast({ title: 'تم الأرشفة', description: `تم أرشفة ${data} سجل وإعادة تعيين الطابور` });
        } else {
          toast({ title: 'لا توجد سجلات قديمة', description: 'الطابور يحتوي فقط على سجلات اليوم' });
        }
        fetchQueue();
      } finally {
        setResetLoading(false);
      }
    };

    // Delete entry
    const deleteEntry = async (entry: QueueEntry) => {
      setActionLoading(entry.id);
      try {
        await clinicService.deleteQueueEntry(entry.id);

        setQueue(prev => prev.filter(q => q.id !== entry.id));
        toast({ title: 'تم الحذف', description: `تم حذف ${entry.patient_name} من الطابور والشاشة` });
      } finally {
        setActionLoading(null);
      }
    };

    // Filtered bookings from MySQL appointments
    const todayBookings = appointments.filter(apt => {
      if (apt.status === 'cancelled' || apt.status === 'no_show') return false;
      if (bookingSearch) {
        const q = bookingSearch.toLowerCase();
        if (!apt.patient_name.toLowerCase().includes(q) && !apt.reference_number.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    // Stats
    const waitingCount = queue.filter(q => q.status === 'waiting').length;
    const calledCount = queue.filter(q => q.status === 'called').length;
    const inConsultCount = queue.filter(q => q.status === 'in_consultation').length;
    const completedCount = queue.filter(q => q.status === 'completed').length;
    const totalActive = waitingCount + calledCount + inConsultCount;

    // Filtered & sorted
    const filteredQueue = filter === 'active'
      ? queue.filter(q => ['waiting', 'called', 'in_consultation'].includes(q.status))
      : queue.filter(q => q.status === filter);

    const sortedQueue = [...filteredQueue].sort((a, b) => {
      const order: Record<QueueStatus, number> = { called: 0, in_consultation: 1, waiting: 2, completed: 3, skipped: 4 };
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      return a.daily_sequence - b.daily_sequence;
    });

    // Next waiting patient info
    const nextWaiting = queue
      .filter(q => q.status === 'waiting')
      .sort((a, b) => {
        if (a.priority !== b.priority) return b.priority - a.priority;
        return a.daily_sequence - b.daily_sequence;
      })[0];

  return {
    queue,
    doctors,
    loading,
    isLive,
    setIsLive,
    lastUpdate,
    filter,
    setFilter,
    actionLoading,
    displayFrozen,
    toggleDisplayFreeze,
    showAddForm,
    setShowAddForm,
    newPatient,
    setNewPatient,
    resetLoading,
    archivedCount,
    showFromBooking,
    setShowFromBooking,
    bookingSearch,
    setBookingSearch,
    editingEntry,
    setEditingEntry,
    editName,
    setEditName,
    editDoctor,
    setEditDoctor,
    editRoom,
    setEditRoom,
    editNotes,
    setEditNotes,
    fetchQueue,
    updateStatus,
    callNext,
    returnToWaiting,
    changePriority,
    addPatient,
    addFromBooking,
    handleEditSave,
    manualReset,
    deleteEntry,
    todayBookings,
    waitingCount,
    calledCount,
    inConsultCount,
    completedCount,
    totalActive,
    sortedQueue,
    nextWaiting,
  };
}
