import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, Clock, Megaphone, Stethoscope } from 'lucide-react';
import type { QueueStatus } from './types';

export const STATUS_CONFIG: Record<QueueStatus, { label: string; color: string; bgColor: string; icon: LucideIcon }> = {
  waiting: { label: 'بالانتظار', color: 'text-amber-700 dark:text-amber-300', bgColor: 'bg-amber-100 dark:bg-amber-900/30', icon: Clock },
  called: { label: 'يُنادى', color: 'text-orange-700 dark:text-orange-300', bgColor: 'bg-orange-100 dark:bg-orange-900/30', icon: Megaphone },
  in_consultation: { label: 'في العيادة', color: 'text-blue-700 dark:text-blue-300', bgColor: 'bg-blue-100 dark:bg-blue-900/30', icon: Stethoscope },
  completed: { label: 'مكتمل', color: 'text-green-700 dark:text-green-300', bgColor: 'bg-green-100 dark:bg-green-900/30', icon: CheckCircle2 },
  skipped: { label: 'تم تجاوزه', color: 'text-red-700 dark:text-red-300', bgColor: 'bg-red-100 dark:bg-red-900/30', icon: AlertCircle },
};
