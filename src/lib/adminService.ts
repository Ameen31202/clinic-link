import { apiDelete, apiGet, apiPatch, apiPost, apiPut, ApiUser, setAuthToken } from '@/lib/api';
import { authService } from '@/lib/auth';

export type AdminClinicStatus = 'active' | 'frozen' | 'suspended' | 'pending';
export type AdminPlan = 'trial' | 'starter' | 'pro' | 'business';
export type AdminSubscriptionStatus = 'active' | 'frozen' | 'expired' | 'cancelled';

export interface AdminClinic {
  id: string;
  name: string;
  slug: string;
  specialty: string;
  city: string;
  phone: string;
  email: string;
  status: AdminClinicStatus;
  subscriptionTier: AdminPlan;
  doctorsCount: number;
  appointmentsThisMonth: number;
  revenue: number;
  createdAt: string;
  lastActivity: string;
  ownerName: string;
}

export interface AdminSubscription {
  id: string;
  clinicId: string;
  clinicName: string;
  ownerName: string;
  city: string;
  plan: AdminPlan;
  status: AdminSubscriptionStatus;
  startDate: string;
  expiresAt: string;
  autoRenew: boolean;
  trialExtended: number;
  lastPayment: string | null;
  totalPaid: number;
  doctorsCount: number;
  appointmentsCount: number;
}

export const adminService = {
  async login(email: string, password: string) {
    const result = await apiPost<{ user: ApiUser; token: string }>('/admin/login', { email, password });
    setAuthToken(result.token);
    return result.user;
  },

  async session() {
    return apiGet<{ user: ApiUser }>('/admin/session');
  },

  async logout() {
    await authService.signOut();
  },

  async getClinics() {
    return apiGet<AdminClinic[]>('/admin/clinics');
  },

  async updateClinic(clinicId: string, updates: Partial<AdminClinic>) {
    return apiPatch<AdminClinic>(`/admin/clinics/${encodeURIComponent(clinicId)}`, updates);
  },

  async deleteClinic(clinicId: string) {
    await apiDelete(`/admin/clinics/${encodeURIComponent(clinicId)}`);
  },

  async getSubscriptions() {
    return apiGet<AdminSubscription[]>('/admin/subscriptions');
  },

  async updateSubscription(subscriptionId: string, updates: Partial<AdminSubscription> & { extendDays?: number }) {
    return apiPatch<AdminSubscription>(`/admin/subscriptions/${encodeURIComponent(subscriptionId)}`, updates);
  },

  async getSettings<T = Record<string, unknown>>() {
    return apiGet<T>('/admin/settings');
  },

  async saveSettings(payload: Record<string, unknown>) {
    return apiPut<{ saved: boolean }>('/admin/settings', payload);
  },
};
