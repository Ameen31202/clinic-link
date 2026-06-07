export type QueueStatus = 'waiting' | 'called' | 'in_consultation' | 'completed' | 'skipped';

export interface QueueEntry {
  id: string;
  patient_name: string;
  reference_number: string;
  daily_sequence: number;
  doctor_name: string;
  room_number: string;
  status: QueueStatus;
  clinic_id: string;
  created_at: string;
  called_at: string | null;
  notes: string | null;
  priority: number;
  entered_at: string | null;
}
