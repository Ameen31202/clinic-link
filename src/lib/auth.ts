import { apiGet, apiPost, ApiUser, setAuthToken } from '@/lib/api';

export const authService = {
  async getSession(): Promise<{ user: ApiUser | null }> {
    return apiGet<{ user: ApiUser | null }>('/auth/session');
  },

  /** Send OTP to email for signup/login. If SMTP is not configured in development, the API may return demo_otp. */
  async sendOtp(email: string, purpose: 'signup' | 'login' = 'signup') {
    return apiPost<{ sent: boolean; emailSent?: boolean; emailConfigured?: boolean; demo_otp?: string; warning?: string }>('/auth/send-otp', { email, purpose });
  },

  async verifyOtpAndSetPassword(email: string, token: string, password: string, username: string, phone?: string) {
    const result = await apiPost<{ user: ApiUser; token: string }>('/auth/verify-signup', {
      email,
      token,
      password,
      username,
      phone,
    });
    setAuthToken(result.token);
    return result.user;
  },

  async signInWithPassword(email: string, password: string) {
    const result = await apiPost<{ user: ApiUser; token: string }>('/auth/login', { email, password });
    setAuthToken(result.token);
    return result.user;
  },

  async verifyLoginOtp(email: string, token: string) {
    const result = await apiPost<{ user: ApiUser; token: string }>('/auth/verify-login-otp', { email, token });
    setAuthToken(result.token);
    return result.user;
  },

  async signOut() {
    try {
      await apiPost('/auth/logout');
    } finally {
      setAuthToken(null);
    }
  },

  async sendPasswordResetOtp(email: string) {
    return apiPost<{ sent: boolean; emailSent?: boolean; emailConfigured?: boolean; demo_otp?: string; warning?: string }>('/auth/reset-password/send', { email });
  },

  async verifyRecoveryOtp(email: string, token: string) {
    return apiPost<{ verified: boolean; resetToken: string }>('/auth/reset-password/verify', { email, token });
  },

  async updatePassword(email: string, password: string, resetToken: string) {
    await apiPost('/auth/reset-password/update', { email, password, resetToken });
  },
};
