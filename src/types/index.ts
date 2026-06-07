export interface Clinic {
  id: string;
  name: string;
  slug: string;
  specialty: string;
  city: string;
  phone: string;
  email: string;
  status: 'active' | 'inactive';
  subscriptionTier: 'starter' | 'pro' | 'business';
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  logoUrl: string;
  coverUrl: string;
}

export interface Service {
  id: string;
  clinicId: string;
  name: string;
  type: 'consultation' | 'followup' | 'lab' | 'xray';
  description: string;
  priceRange: string;
  duration: number;
  isActive: boolean;
  icon: string;
}

export interface DoctorScheduleSlot {
  day: string; // 'sunday' | 'monday' | ... | 'saturday'
  startTime: string; // e.g. '09:00'
  endTime: string; // e.g. '17:00'
  isActive: boolean;
}

export interface Doctor {
  id: string;
  clinicId: string;
  name: string;
  specialty: string;
  subSpecialties?: string[];
  certifications?: string[];
  bio: string;
  avatarUrl: string;
  ratingAvg: number;
  ratingCount: number;
  status: 'available' | 'busy' | 'offline' | 'frozen';
  nextAvailable: string;
  services: string[];
  schedule: DoctorScheduleSlot[];
}

export interface Appointment {
  id: string;
  clinicId: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  serviceId: string;
  doctorId: string;
  datetime: string;
  status: 'pending' | 'confirmed' | 'checked_in' | 'in_consultation' | 'completed' | 'cancelled' | 'rescheduled' | 'no_show';
  qrToken: string;
  referenceNumber: string;
  createdAt: string;
}

export interface Review {
  id: string;
  clinicId: string;
  doctorId: string;
  appointmentId: string;
  patientName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isVerified: boolean;
}

export interface ContentPost {
  id: string;
  clinicId: string;
  type: 'article' | 'faq' | 'guide';
  title: string;
  bodyHtml: string;
  coverImageUrl: string;
  slug: string;
  publishedAt: string;
}

export interface Subscription {
  id: string;
  clinicId: string;
  planTier: 'starter' | 'pro' | 'business';
  status: 'active' | 'cancelled' | 'past_due';
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

export interface BookingState {
  step: number;
  selectedSpecialty: string;
  selectedDoctor: Doctor | null;
  selectedDate: string;
  selectedTime: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  confirmed: boolean;
  referenceNumber: string;
  qrToken: string;
}
