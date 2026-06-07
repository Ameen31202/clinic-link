import {
  Users, Clock, Stethoscope, CheckCircle2,
  Play, Pause, SkipForward, RefreshCw,
  UserCheck, PhoneCall, Megaphone, ExternalLink, Plus, Trash2,
  CalendarPlus, Search, Monitor, Snowflake,
  ArrowUp, ArrowDown, Edit3, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { StatCard } from './queue-management/StatCard';
import { STATUS_CONFIG } from './queue-management/status';
import { useQueueManagement } from './queue-management/useQueueManagement';

export default function QueueManagement() {
  const {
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
  } = useQueueManagement();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="size-10 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">جارِ تحميل الطابور...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            إدارة الطابور والبث
            {isLive && (
              <span className="relative flex size-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-2.5 bg-green-500" />
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            تحكم كامل بالطابور وشاشة البث —{' '}
            <a href="/display/queue" target="_blank" className="text-primary hover:underline inline-flex items-center gap-0.5">
              <ExternalLink className="size-3" /> فتح شاشة البث
            </a>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Display Freeze Toggle */}
          <Button
            variant={displayFrozen ? 'default' : 'outline'}
            size="sm"
            className={`gap-1.5 ${displayFrozen ? 'bg-cyan-600 hover:bg-cyan-700 text-white' : 'text-cyan-600 border-cyan-300 dark:border-cyan-700'}`}
            onClick={toggleDisplayFreeze}
          >
            <Snowflake className={`size-3.5 ${displayFrozen ? 'animate-pulse' : ''}`} />
            {displayFrozen ? 'الشاشة مجمّدة' : 'تجميد الشاشة'}
          </Button>

          <Button
            variant={isLive ? 'default' : 'outline'}
            size="sm"
            className={`gap-1.5 ${isLive ? 'bg-green-600 hover:bg-green-700' : ''}`}
            onClick={() => setIsLive(!isLive)}
          >
            {isLive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {isLive ? 'مباشر' : 'متوقف'}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={fetchQueue}>
            <RefreshCw className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Display Frozen Warning */}
      {displayFrozen && (
        <div className="p-3 rounded-xl border-2 border-cyan-400/50 bg-cyan-50 dark:bg-cyan-900/20 flex items-center gap-3 animate-in fade-in">
          <Snowflake className="size-5 text-cyan-600 animate-pulse" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-cyan-800 dark:text-cyan-200">شاشة البث مجمّدة</p>
            <p className="text-xs text-cyan-600 dark:text-cyan-300">التغييرات التي تجريها لن تظهر على الشاشة حتى تفك التجميد</p>
          </div>
          <Button size="sm" onClick={toggleDisplayFreeze} className="gap-1.5 bg-cyan-600 hover:bg-cyan-700">
            <Play className="size-3.5" />
            فك التجميد
          </Button>
        </div>
      )}

      {/* Archive notification */}
      {archivedCount !== null && archivedCount > 0 && (
        <div className="p-3 rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="size-4 text-green-600" />
          <span className="text-sm text-green-700 dark:text-green-300">
            تم أرشفة {archivedCount} سجل من اليوم السابق تلقائيًا
          </span>
        </div>
      )}

      {/* Quick Actions Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Call Next */}
        <div className="lg:col-span-2 p-4 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Megaphone className="size-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold">مناداة المريض التالي</p>
              <p className="text-xs text-muted-foreground">
                {nextWaiting
                  ? `${waitingCount} بالانتظار — التالي: ${nextWaiting.patient_name}`
                  : 'لا يوجد مرضى بالانتظار'}
              </p>
            </div>
          </div>
          <Button
            onClick={callNext}
            disabled={waitingCount === 0}
            className="gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0] h-11 px-6"
          >
            <PhoneCall className="size-4" />
            نادِ التالي
          </Button>
        </div>

        {/* Quick Add Buttons */}
        <div className="p-4 rounded-xl border bg-card flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">إضافة سريعة</p>
          <Button
            size="sm"
            className="gap-1.5 w-full"
            onClick={() => { setShowAddForm(!showAddForm); setShowFromBooking(false); }}
          >
            <Plus className="size-3.5" />
            إضافة مريض جديد
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 w-full text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-800 dark:hover:bg-blue-900/20"
            onClick={() => { setShowFromBooking(!showFromBooking); setShowAddForm(false); }}
          >
            <CalendarPlus className="size-3.5" />
            إحالة من المواعيد
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 w-full text-orange-600 border-orange-200 hover:bg-orange-50 dark:border-orange-800 dark:hover:bg-orange-900/20"
            onClick={manualReset}
            disabled={resetLoading}
          >
            {resetLoading ? <RefreshCw className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
            أرشفة وإعادة تعيين
          </Button>
        </div>
      </div>

      {/* Add Patient Form */}
      {showAddForm && (
        <div className="p-5 rounded-xl border bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
          <h3 className="font-semibold flex items-center gap-2">
            <Plus className="size-4 text-primary" />
            إضافة مريض جديد — يظهر فورًا على شاشة البث
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">اسم المريض *</Label>
              <Input
                placeholder="الاسم الكامل"
                value={newPatient.name}
                onChange={e => setNewPatient(p => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">الطبيب المعالج *</Label>
              <select
                value={newPatient.doctor}
                onChange={e => setNewPatient(p => ({ ...p, doctor: e.target.value }))}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">اختر الطبيب</option>
                {doctors.map(d => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">رقم الباب</Label>
              <Input
                placeholder="1"
                value={newPatient.room}
                onChange={e => setNewPatient(p => ({ ...p, room: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">ملاحظات</Label>
              <Input
                placeholder="اختياري..."
                value={newPatient.notes}
                onChange={e => setNewPatient(p => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={addPatient} disabled={actionLoading === 'add'} className="gap-1.5">
              {actionLoading === 'add' ? <RefreshCw className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              إضافة للطابور والشاشة
            </Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>إلغاء</Button>
          </div>
        </div>
      )}

      {/* Add from Bookings */}
      {showFromBooking && (
        <div className="p-5 rounded-xl border bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <CalendarPlus className="size-4 text-blue-600" />
              إحالة مريض من المواعيد إلى الطابور والشاشة
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setShowFromBooking(false)} className="text-xs">إغلاق</Button>
          </div>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم أو رقم المرجع..."
              className="pr-9"
              value={bookingSearch}
              onChange={e => setBookingSearch(e.target.value)}
            />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border p-2">
            {todayBookings.slice(0, 10).map(apt => {
              const doctor = doctors.find(d => d.id === apt.doctor_id);
              const isInQueue = queue.some(q => q.patient_name === apt.patient_name && q.status !== 'completed' && q.status !== 'skipped');
              return (
                <div
                  key={apt.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                    isInQueue ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800' : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{apt.patient_name}</p>
                      {isInQueue && (
                        <Badge variant="secondary" className="text-[9px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                          في الطابور ✓
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {doctor?.name || 'غير محدد'} • {apt.reference_number}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={isInQueue ? 'ghost' : 'outline'}
                    className={`gap-1 text-xs h-8 shrink-0 ${!isInQueue ? 'text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-800 dark:hover:bg-blue-900/20' : ''}`}
                    disabled={isInQueue || actionLoading === 'add-booking'}
                    onClick={() => addFromBooking(apt.patient_name, doctor?.name || 'غير محدد', apt.reference_number)}
                  >
                    {isInQueue ? (
                      <CheckCircle2 className="size-3 text-green-600" />
                    ) : (
                      <>
                        <Plus className="size-3" />
                        إحالة
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
            {todayBookings.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-6">لا توجد حجوزات مطابقة</p>
            )}
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard icon={Users} label="الإجمالي النشط" value={totalActive} color="bg-gray-600" />
        <StatCard icon={Clock} label="بالانتظار" value={waitingCount} color="bg-amber-500" />
        <StatCard icon={Megaphone} label="يُنادى (على الشاشة)" value={calledCount} color="bg-orange-500" />
        <StatCard icon={Stethoscope} label="في العيادة" value={inConsultCount} color="bg-blue-500" />
        <StatCard icon={CheckCircle2} label="مكتمل اليوم" value={completedCount} color="bg-green-500" />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 p-1 rounded-lg bg-muted overflow-x-auto">
        {([
          { key: 'active', label: `النشطين (${totalActive})` },
          { key: 'waiting', label: `بالانتظار (${waitingCount})` },
          { key: 'called', label: `يُنادى (${calledCount})` },
          { key: 'in_consultation', label: `في العيادة (${inConsultCount})` },
          { key: 'completed', label: `مكتمل (${completedCount})` },
          { key: 'skipped', label: `تجاوز (${queue.filter(q => q.status === 'skipped').length})` },
        ] as const).map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              filter === f.key ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Queue List */}
      <div className="space-y-3">
        {sortedQueue.map(entry => {
          const statusCfg = STATUS_CONFIG[entry.status];
          const StatusIcon = statusCfg.icon;
          const isLoading = actionLoading === entry.id;

          return (
            <div
              key={entry.id}
              className={`p-4 rounded-xl border bg-card transition-all duration-300 ${
                isLoading ? 'opacity-60 pointer-events-none' : 'hover:shadow-sm'
              } ${entry.status === 'called' ? 'border-orange-300 dark:border-orange-700 bg-orange-50/50 dark:bg-orange-900/10' : ''}
              ${entry.status === 'completed' || entry.status === 'skipped' ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-4">
                {/* Sequence Number */}
                <div className={`size-12 rounded-xl flex items-center justify-center shrink-0 ${statusCfg.bgColor}`}>
                  <span className={`text-lg font-bold ${statusCfg.color}`}>{entry.daily_sequence}</span>
                </div>

                {/* Patient Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm">{entry.patient_name}</h3>
                    <Badge variant="secondary" className={`text-[10px] px-1.5 gap-0.5 ${statusCfg.bgColor} ${statusCfg.color}`}>
                      <StatusIcon className="size-2.5" />
                      {statusCfg.label}
                    </Badge>
                    {entry.status === 'called' && (
                      <Badge className="text-[9px] bg-orange-500 text-white animate-pulse gap-1">
                        <Monitor className="size-2.5" />
                        يظهر على الشاشة
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                    <span className="font-mono">{entry.reference_number}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <UserCheck className="size-3" />
                      {entry.doctor_name}
                    </span>
                    <span>•</span>
                    <span>باب {entry.room_number}</span>
                    {entry.notes && (
                      <>
                        <span>•</span>
                        <span className="text-blue-500 dark:text-blue-400">{entry.notes}</span>
                      </>
                    )}
                  </div>
                  {/* Time info */}
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>أُضيف: {new Date(entry.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</span>
                    {entry.called_at && (
                      <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                        <Megaphone className="size-3" />
                        نودي: {new Date(entry.called_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {entry.entered_at && (
                      <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                        <Stethoscope className="size-3" />
                        دخل: {new Date(entry.entered_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {entry.status === 'waiting' && (
                    <>
                      {/* Priority controls */}
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0"
                          onClick={() => changePriority(entry, 'up')}
                          disabled={isLoading}
                          title="تقديم"
                        >
                          <ArrowUp className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0"
                          onClick={() => changePriority(entry, 'down')}
                          disabled={isLoading}
                          title="تأخير"
                        >
                          <ArrowDown className="size-3" />
                        </Button>
                      </div>
                      <Button
                        size="sm"
                        className="gap-1 text-xs bg-orange-500 hover:bg-orange-600 h-8"
                        onClick={() => updateStatus(entry, 'called')}
                        disabled={isLoading}
                      >
                        <Megaphone className="size-3" />
                        <span className="hidden sm:inline">نادِ</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8"
                        onClick={() => {
                          setEditingEntry(entry);
                          setEditName(entry.patient_name);
                          setEditDoctor(entry.doctor_name);
                          setEditRoom(entry.room_number);
                          setEditNotes(entry.notes || '');
                        }}
                        title="تعديل"
                      >
                        <Edit3 className="size-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
                        onClick={() => updateStatus(entry, 'skipped')}
                        disabled={isLoading}
                        title="تجاوز"
                      >
                        <SkipForward className="size-3" />
                      </Button>
                    </>
                  )}

                  {entry.status === 'called' && (
                    <>
                      <Button
                        size="sm"
                        className="gap-1 text-xs bg-blue-600 hover:bg-blue-700 h-8"
                        onClick={() => updateStatus(entry, 'in_consultation')}
                        disabled={isLoading}
                      >
                        <Stethoscope className="size-3" />
                        <span className="hidden sm:inline">دخول العيادة</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8"
                        onClick={() => returnToWaiting(entry)}
                        disabled={isLoading}
                        title="إعادة للانتظار"
                      >
                        <RefreshCw className="size-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20"
                        onClick={() => updateStatus(entry, 'skipped')}
                        disabled={isLoading}
                        title="تجاوز"
                      >
                        <SkipForward className="size-3" />
                      </Button>
                    </>
                  )}

                  {entry.status === 'in_consultation' && (
                    <>
                      <Button
                        size="sm"
                        className="gap-1 text-xs bg-green-600 hover:bg-green-700 h-8"
                        onClick={() => updateStatus(entry, 'completed')}
                        disabled={isLoading}
                      >
                        <CheckCircle2 className="size-3" />
                        <span className="hidden sm:inline">إنهاء</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs h-8"
                        onClick={() => updateStatus(entry, 'called')}
                        disabled={isLoading}
                        title="إعادة المناداة"
                      >
                        <Megaphone className="size-3" />
                      </Button>
                    </>
                  )}

                  {(entry.status === 'completed' || entry.status === 'skipped') && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs h-8"
                        onClick={() => returnToWaiting(entry)}
                        disabled={isLoading}
                        title="إعادة للطابور"
                      >
                        <RefreshCw className="size-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs h-8 text-red-600 hover:text-red-700"
                        onClick={() => deleteEntry(entry)}
                        disabled={isLoading}
                        title="حذف"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {sortedQueue.length === 0 && (
        <div className="text-center py-16 rounded-xl border bg-card">
          <div className="size-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <Users className="size-7 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-muted-foreground">لا يوجد مرضى</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {filter === 'active' ? 'الطابور فارغ — أضف مريضًا أو أحل من المواعيد' : 'لا يوجد مرضى بهذه الحالة'}
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <Button size="sm" className="gap-1.5" onClick={() => setShowAddForm(true)}>
              <Plus className="size-3.5" />
              إضافة مريض
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowFromBooking(true)}>
              <CalendarPlus className="size-3.5" />
              من المواعيد
            </Button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="text-center text-xs text-muted-foreground pt-4 border-t space-y-1">
        <p>
          آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          {' • '}
          <span className="text-primary">التغييرات تنعكس على شاشة البث خلال 5 ثوانٍ</span>
        </p>
        {displayFrozen && (
          <p className="text-cyan-600 dark:text-cyan-400 font-medium">
            ⚠ شاشة البث مجمّدة — لن تعكس التغييرات حتى تفك التجميد
          </p>
        )}
      </div>

      {/* Edit Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditingEntry(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-card border p-6 shadow-2xl animate-in fade-in zoom-in-95" dir="rtl">
            <button
              onClick={() => setEditingEntry(null)}
              className="absolute top-4 left-4 size-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Edit3 className="size-5 text-primary" />
              </div>
              <div>
                <h3 className="font-bold">تعديل بيانات المريض</h3>
                <p className="text-xs text-muted-foreground">#{editingEntry.daily_sequence} — {editingEntry.reference_number}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs">اسم المريض</Label>
                <Input value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">الطبيب</Label>
                  <select
                    value={editDoctor}
                    onChange={e => setEditDoctor(e.target.value)}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">رقم الباب</Label>
                  <Input value={editRoom} onChange={e => setEditRoom(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">ملاحظات</Label>
                <Input value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="اختياري" />
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <Button className="flex-1 gap-1.5" onClick={handleEditSave} disabled={actionLoading === editingEntry.id}>
                <CheckCircle2 className="size-4" />
                حفظ التعديلات
              </Button>
              <Button variant="outline" onClick={() => setEditingEntry(null)}>إلغاء</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
