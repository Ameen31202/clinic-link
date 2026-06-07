import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api';

export interface Clinic {
  id: string;
  name: string;
  slug?: string;
  specialty: string;
  city: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  cover_url?: string | null;
  description: string | null;
  owner_id: string;
  subscription_plan: string;
  subscription_start: string;
  subscription_end: string;
  is_active: boolean;
  working_hours: Record<string, unknown> | unknown[] | null;
  social_links: Record<string, unknown> | null;
  created_at: string;
}

export interface ClinicMember {
  id: string;
  clinic_id: string;
  user_id: string;
  role: string;
  created_at: string;
}

export interface DoctorScheduleSlot {
  day: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface DbDoctor {
  id: string;
  clinic_id: string;
  name: string;
  specialty: string;
  sub_specialties: string[];
  certifications: string[];
  bio: string;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
  status: string;
  services: string[];
  schedule: DoctorScheduleSlot[];
  room_number?: string | null;
  next_available?: string | null;
  created_at: string;
}

export interface DbService {
  id: string;
  clinic_id: string;
  name: string;
  type: string;
  description: string;
  price_range: string;
  duration: number;
  duration_minutes?: number;
  is_active: boolean;
  icon: string;
  created_at: string;
}

export interface DbAppointment {
  id: string;
  clinic_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  service_id: string | null;
  doctor_id: string | null;
  datetime: string;
  start_at?: string;
  end_at?: string | null;
  status: string;
  qr_token: string;
  reference_number: string;
  notes: string | null;
  created_at: string;
  clinic_name?: string;
  clinic_slug?: string;
  doctor_name?: string | null;
  doctor_specialty?: string | null;
  doctor_avatar_url?: string | null;
  service_name?: string | null;
  service_type?: string | null;
}


export interface LiveQueueEntry {
  id: string;
  clinic_id: string;
  appointment_id?: string | null;
  patient_id?: string | null;
  doctor_id?: string | null;
  patient_name: string;
  reference_number: string;
  daily_sequence: number;
  doctor_name: string;
  room_number: string;
  status: 'waiting' | 'called' | 'in_consultation' | 'completed' | 'skipped';
  priority: number;
  queue_date?: string;
  created_at: string;
  called_at: string | null;
  entered_at: string | null;
  completed_at?: string | null;
  skipped_at?: string | null;
  notes: string | null;
}

export interface ClinicContentBlock {
  id: string;
  type: 'hero' | 'about' | 'services' | 'doctors' | 'reviews' | 'contact' | 'faq' | 'gallery';
  visible: boolean;
  order: number;
  data: Record<string, unknown>;
}

export interface ClinicContentPayload {
  blocks: ClinicContentBlock[];
  lastSaved: string | null;
  isDraft: boolean;
}


export interface PublicReview {
  id: string;
  patientName: string;
  rating: number;
  comment: string;
  created_at?: string;
}

export interface PublicClinicData {
  clinic: Clinic;
  doctors: DbDoctor[];
  services: DbService[];
  reviews: PublicReview[];
}

export interface DashboardStats {
  todayAppointments: number;
  completedToday: number;
  pendingToday: number;
  cancelledToday: number;
  noShowToday: number;
  totalPatients: number;
  monthlyRevenue: number;
  avgRating: number;
  queueLength: number;
  avgWaitTime: string;
}

export interface DashboardSubscription {
  plan: string;
  status?: string;
  startDate?: string;
  expiresAt: string;
  trialExtended?: number;
}

export interface DashboardData {
  clinic?: Clinic | null;
  stats: Partial<DashboardStats>;
  appointments: DbAppointment[];
  doctors: DbDoctor[];
  subscription?: DashboardSubscription | null;
}

export interface AnalyticsTrendRow {
  dow?: number;
  month_key?: string;
  bookings: number;
  completed: number;
  cancelled: number;
}

export interface ServiceDistributionRow {
  name: string;
  value: number;
}

export interface DoctorPerformanceRow {
  id: string;
  name: string;
  specialty: string;
  avatar_url?: string | null;
  status: string;
  appointments: number;
  completed: number;
  cancelled: number;
  rating_avg: number;
}

export interface ClinicAnalytics {
  kpis: {
    totalAppointments: number;
    completionRate: number;
    newPatients: number;
    avgRating: number;
    reviewsCount: number;
  };
  weekly: AnalyticsTrendRow[];
  monthly: AnalyticsTrendRow[];
  serviceDistribution: ServiceDistributionRow[];
  doctorPerformance: DoctorPerformanceRow[];
}

export const clinicService = {
  // ========== CLINICS ==========

  async createClinic(data: {
    name: string;
    specialty: string;
    city: string;
    address?: string;
    phone?: string;
    email?: string;
    ownerId: string;
  }): Promise<Clinic> {
    return apiPost<Clinic>('/clinics', data);
  },

  async getUserClinics(userId: string): Promise<Clinic[]> {
    return apiGet<Clinic[]>(`/clinics?ownerId=${encodeURIComponent(userId)}`);
  },

  async getClinicById(clinicIdOrSlug: string): Promise<Clinic | null> {
    try {
      return await apiGet<Clinic>(`/clinics/${encodeURIComponent(clinicIdOrSlug)}`);
    } catch (error) {
      console.error('Error fetching clinic:', error);
      return null;
    }
  },

  async getActiveClinic(userId: string): Promise<Clinic | null> {
    const savedClinicId = localStorage.getItem('cl_active_clinic_id');

    if (savedClinicId) {
      const clinic = await this.getClinicById(savedClinicId);
      if (clinic && clinic.owner_id === userId) return clinic;
    }

    const clinics = await this.getUserClinics(userId);
    if (clinics.length > 0) {
      localStorage.setItem('cl_active_clinic_id', clinics[0].id);
      return clinics[0];
    }

    return null;
  },

  setActiveClinic(clinicId: string) {
    localStorage.setItem('cl_active_clinic_id', clinicId);
  },

  getActiveClinicId(): string | null {
    return localStorage.getItem('cl_active_clinic_id') || 'clinic-001';
  },

  async updateClinic(clinicId: string, updates: Partial<Omit<Clinic, 'id' | 'owner_id' | 'created_at'>>) {
    return apiPatch<Clinic>(`/clinics/${encodeURIComponent(clinicId)}`, updates);
  },

  async getAllActiveClinics(): Promise<Clinic[]> {
    try {
      return await apiGet<Clinic[]>('/clinics?active=true');
    } catch (error) {
      console.error('Error fetching all clinics:', error);
      return [];
    }
  },


  // ========== DASHBOARD ==========

  async getDashboard(clinicId: string): Promise<DashboardData> {
    return apiGet<DashboardData>(`/clinics/${encodeURIComponent(clinicId)}/dashboard`);
  },

  async lookupPatientAppointments(params: { reference?: string; phone?: string; qr?: string }): Promise<DbAppointment[]> {
    const query = new URLSearchParams();
    if (params.reference) query.set('reference', params.reference);
    if (params.phone) query.set('phone', params.phone);
    if (params.qr) query.set('qr', params.qr);
    return apiGet<DbAppointment[]>(`/patient-portal/appointments?${query.toString()}`);
  },

  // ========== DOCTORS ==========

  async getDoctors(clinicId: string): Promise<DbDoctor[]> {
    try {
      return await apiGet<DbDoctor[]>(`/clinics/${encodeURIComponent(clinicId)}/doctors`);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      return [];
    }
  },

  async addDoctor(doctor: Omit<DbDoctor, 'id' | 'created_at'>): Promise<DbDoctor> {
    return apiPost<DbDoctor>(`/clinics/${encodeURIComponent(doctor.clinic_id)}/doctors`, doctor);
  },

  async updateDoctor(doctorId: string, updates: Partial<DbDoctor>): Promise<DbDoctor> {
    return apiPatch<DbDoctor>(`/doctors/${encodeURIComponent(doctorId)}`, updates);
  },

  async deleteDoctor(doctorId: string): Promise<void> {
    await apiDelete(`/doctors/${encodeURIComponent(doctorId)}`);
  },

  // ========== SERVICES ==========

  async getServices(clinicId: string): Promise<DbService[]> {
    try {
      return await apiGet<DbService[]>(`/clinics/${encodeURIComponent(clinicId)}/services`);
    } catch (error) {
      console.error('Error fetching services:', error);
      return [];
    }
  },

  async addService(service: Omit<DbService, 'id' | 'created_at'>): Promise<DbService> {
    return apiPost<DbService>(`/clinics/${encodeURIComponent(service.clinic_id)}/services`, service);
  },

  async updateService(serviceId: string, updates: Partial<DbService>): Promise<DbService> {
    return apiPatch<DbService>(`/services/${encodeURIComponent(serviceId)}`, updates);
  },

  async deleteService(serviceId: string): Promise<void> {
    await apiDelete(`/services/${encodeURIComponent(serviceId)}`);
  },

  // ========== APPOINTMENTS ==========

  async getAppointments(clinicId: string): Promise<DbAppointment[]> {
    try {
      return await apiGet<DbAppointment[]>(`/clinics/${encodeURIComponent(clinicId)}/appointments`);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      return [];
    }
  },

  async searchAppointments(clinicId: string, params: { reference?: string; phone?: string }): Promise<DbAppointment[]> {
    const query = new URLSearchParams();
    if (params.reference) query.set('reference', params.reference);
    if (params.phone) query.set('phone', params.phone);
    return apiGet<DbAppointment[]>(`/clinics/${encodeURIComponent(clinicId)}/appointments?${query.toString()}`);
  },

  async addAppointment(appointment: Omit<DbAppointment, 'id' | 'created_at'>): Promise<DbAppointment> {
    return apiPost<DbAppointment>(`/clinics/${encodeURIComponent(appointment.clinic_id)}/appointments`, appointment);
  },

  async updateAppointment(appointmentId: string, updates: Partial<DbAppointment>): Promise<DbAppointment> {
    return apiPatch<DbAppointment>(`/appointments/${encodeURIComponent(appointmentId)}`, updates);
  },

  async deleteAppointment(appointmentId: string): Promise<void> {
    await apiDelete(`/appointments/${encodeURIComponent(appointmentId)}`);
  },

  async getAppointmentByReference(referenceNumber: string): Promise<DbAppointment | null> {
    return apiGet<DbAppointment | null>(`/appointments/reference/${encodeURIComponent(referenceNumber)}`);
  },


  async lookupAppointments(clinicId: string, params: { reference?: string; phone?: string; qr?: string }): Promise<DbAppointment[]> {
    const query = new URLSearchParams();
    if (params.reference) query.set('reference', params.reference);
    if (params.phone) query.set('phone', params.phone);
    if (params.qr) query.set('qr', params.qr);
    return apiGet<DbAppointment[]>(`/clinics/${encodeURIComponent(clinicId)}/appointments/lookup?${query.toString()}`);
  },

  async getAnalytics(clinicId: string): Promise<ClinicAnalytics> {
    return apiGet<ClinicAnalytics>(`/clinics/${encodeURIComponent(clinicId)}/analytics`);
  },

  async getPublicData(clinicId: string): Promise<PublicClinicData> {
    return apiGet<PublicClinicData>(`/clinics/${encodeURIComponent(clinicId)}/public-data`);
  },

  async getDoctorProfile(doctorId: string): Promise<{ doctor: DbDoctor; clinic: Clinic | null; services: DbService[]; reviews: PublicReview[] }> {
    return apiGet(`/doctors/${encodeURIComponent(doctorId)}`);
  },

  // ========== LIVE QUEUE ==========

  async getLiveQueue(clinicId: string, activeOnly = false): Promise<LiveQueueEntry[]> {
    return apiGet<LiveQueueEntry[]>(`/live-queue?clinicId=${encodeURIComponent(clinicId)}&activeOnly=${activeOnly}`);
  },

  async addQueueEntry(entry: Partial<LiveQueueEntry> & { patient_name: string; doctor_name: string; clinic_id?: string; clinicId?: string }): Promise<LiveQueueEntry> {
    return apiPost<LiveQueueEntry>('/live-queue', entry);
  },

  async updateQueueEntry(id: string, updates: Partial<LiveQueueEntry>): Promise<LiveQueueEntry> {
    return apiPatch<LiveQueueEntry>(`/live-queue/${encodeURIComponent(id)}`, updates);
  },

  async deleteQueueEntry(id: string): Promise<void> {
    await apiDelete(`/live-queue/${encodeURIComponent(id)}`);
  },

  async resetDailyQueue(clinicId: string): Promise<number> {
    return apiPost<number>('/live-queue/reset', { clinicId });
  },

  async getQueueDisplaySettings(clinicId: string): Promise<{ isLive: boolean; isFrozen: boolean; isMuted: boolean; patientsPerPage: number; pageFlipIntervalSeconds: number; announcementSoundEnabled: boolean; displayTitle: string }> {
    return apiGet(`/clinics/${encodeURIComponent(clinicId)}/queue-display-settings`);
  },

  async updateQueueDisplaySettings(clinicId: string, updates: Partial<{ isLive: boolean; isFrozen: boolean; isMuted: boolean; patientsPerPage: number; pageFlipIntervalSeconds: number; announcementSoundEnabled: boolean; displayTitle: string }>) {
    return apiPatch(`/clinics/${encodeURIComponent(clinicId)}/queue-display-settings`, updates);
  },

  // ========== CONTENT ==========

  async getContent(clinicId: string): Promise<ClinicContentPayload | null> {
    return apiGet<ClinicContentPayload | null>(`/clinics/${encodeURIComponent(clinicId)}/content`);
  },

  async saveContent(clinicId: string, content: ClinicContentPayload): Promise<ClinicContentPayload> {
    return apiPut<ClinicContentPayload>(`/clinics/${encodeURIComponent(clinicId)}/content`, content);
  },
};
