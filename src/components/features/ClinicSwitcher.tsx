import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { clinicService, type Clinic } from '@/lib/clinicService';
import { useToast } from '@/hooks/use-toast';

interface ClinicSwitcherProps {
  onClinicChange?: (clinic: Clinic) => void;
}

export default function ClinicSwitcher({ onClinicChange }: ClinicSwitcherProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [activeClinicId, setActiveClinicId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showList, setShowList] = useState(false);

  const loadClinics = useCallback(async () => {
    if (!user) return;
    try {
      const data = await clinicService.getUserClinics(user.id);
      setClinics(data);
      const savedId = localStorage.getItem('cl_active_clinic_id');
      if (savedId && data.find(c => c.id === savedId)) {
        setActiveClinicId(savedId);
      } else if (data.length > 0) {
        setActiveClinicId(data[0].id);
        clinicService.setActiveClinic(data[0].id);
      }
    } catch (err) {
      console.error('Error loading clinics:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadClinics();
  }, [loadClinics]);

  const switchClinic = (clinic: Clinic) => {
    setActiveClinicId(clinic.id);
    clinicService.setActiveClinic(clinic.id);
    setShowList(false);
    toast({ title: 'تم التبديل', description: `العيادة النشطة: ${clinic.name}` });
    onClinicChange?.(clinic);
  };

  const activeClinic = clinics.find(c => c.id === activeClinicId);

  const getSubscriptionStatus = (clinic: Clinic) => {
    const now = new Date();
    const end = new Date(clinic.subscription_end);
    const daysLeft = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (!clinic.is_active) return { label: 'مجمّدة', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: AlertTriangle };
    if (daysLeft <= 0) return { label: 'منتهية', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: AlertTriangle };
    if (daysLeft <= 3) return { label: `${daysLeft} أيام متبقية`, color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300', icon: Clock };
    return { label: `${daysLeft} يوم`, color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle2 };
  };

  if (loading) {
    return (
      <div className="px-3 py-2">
        <div className="h-10 rounded-lg bg-muted animate-pulse" />
      </div>
    );
  }

  if (clinics.length === 0) {
    return (
      <div className="px-3 py-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-1.5 border-dashed border-primary/50 text-primary hover:bg-primary/5"
          onClick={() => navigate('/register')}
        >
          <Plus className="size-3.5" />
          إنشاء عيادة جديدة
        </Button>
      </div>
    );
  }

  return (
    <div className="px-3 py-2 relative">
      {/* Active Clinic Button */}
      <button
        onClick={() => setShowList(!showList)}
        className="w-full p-2.5 rounded-lg border bg-sidebar-accent/50 hover:bg-sidebar-accent transition-colors text-right"
      >
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Building2 className="size-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-sidebar-foreground truncate">
              {activeClinic?.name || 'اختر عيادة'}
            </p>
            <p className="text-[10px] text-sidebar-foreground/60 truncate">
              {activeClinic?.specialty} • {activeClinic?.city}
            </p>
          </div>
          {clinics.length > 1 && (
            <Badge variant="secondary" className="text-[9px] shrink-0">
              {clinics.length}
            </Badge>
          )}
        </div>
      </button>

      {/* Dropdown List */}
      {showList && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowList(false)} />
          <div className="absolute top-full left-3 right-3 mt-1 z-50 rounded-xl border bg-popover shadow-xl max-h-80 overflow-y-auto animate-in fade-in slide-in-from-top-1">
            <div className="p-2 space-y-1">
              <p className="text-[10px] font-medium text-muted-foreground px-2 py-1">عياداتك ({clinics.length})</p>
              {clinics.map(clinic => {
                const status = getSubscriptionStatus(clinic);
                const StatusIcon = status.icon;
                const isActive = clinic.id === activeClinicId;
                return (
                  <button
                    key={clinic.id}
                    onClick={() => switchClinic(clinic)}
                    className={`w-full p-2.5 rounded-lg text-right transition-colors flex items-center gap-2.5 ${
                      isActive ? 'bg-primary/10 border border-primary/30' : 'hover:bg-muted'
                    }`}
                  >
                    <div className="size-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Building2 className="size-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold truncate">{clinic.name}</p>
                        {isActive && <CheckCircle2 className="size-3 text-primary shrink-0" />}
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {clinic.specialty} • {clinic.city}
                      </p>
                    </div>
                    <Badge variant="secondary" className={`text-[9px] shrink-0 gap-0.5 ${status.color}`}>
                      <StatusIcon className="size-2.5" />
                      {status.label}
                    </Badge>
                  </button>
                );
              })}
            </div>

            {/* Add New Clinic */}
            <div className="border-t p-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-xs text-primary hover:text-primary hover:bg-primary/5"
                onClick={() => { setShowList(false); navigate('/register'); }}
              >
                <Plus className="size-3.5" />
                إضافة عيادة جديدة
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
