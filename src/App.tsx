import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/hooks/useTheme';
import { AuthProvider } from '@/hooks/useAuth';
import LoadingSpinner from '@/components/layout/LoadingSpinner';
import AuthGuard from '@/components/layout/AuthGuard';
import AdminGuard from '@/components/layout/AdminGuard';
import AppErrorBoundary from '@/components/layout/AppErrorBoundary';

const HomePage = lazy(() => import('@/pages/HomePage'));
const ClinicPage = lazy(() => import('@/pages/ClinicPage'));
const BookingPage = lazy(() => import('@/pages/BookingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
const PatientPortalPage = lazy(() => import('@/pages/PatientPortalPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const AdminLoginPage = lazy(() => import('@/pages/AdminLoginPage'));
const AdminSettingsPage = lazy(() => import('@/pages/AdminSettingsPage'));
const ClinicBookingLookupPage = lazy(() => import('@/pages/ClinicBookingLookupPage'));
const LiveQueueDisplayPage = lazy(() => import('@/pages/LiveQueueDisplayPage'));
const DoctorProfilePage = lazy(() => import('@/pages/DoctorProfilePage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const RegisterClinicPage = lazy(() => import('@/pages/RegisterClinicPage'));
const AdminSubscriptionsPage = lazy(() => import('@/pages/AdminSubscriptionsPage'));

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <AppErrorBoundary>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/clinic/:slug" element={<ClinicPage />} />
          <Route path="/clinic/:slug/book" element={<BookingPage />} />
          <Route path="/clinic/:slug/lookup" element={<ClinicBookingLookupPage />} />
          <Route path="/dashboard/*" element={<AuthGuard><DashboardPage /></AuthGuard>} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/patient" element={<PatientPortalPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminGuard><AdminPage /></AdminGuard>} />
          <Route path="/admin/settings" element={<AdminGuard><AdminSettingsPage /></AdminGuard>} />
          <Route path="/admin/subscriptions" element={<AdminGuard><AdminSubscriptionsPage /></AdminGuard>} />
          <Route path="/doctor/:doctorId" element={<DoctorProfilePage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/register" element={<RegisterClinicPage />} />
          <Route path="/display/queue" element={<LiveQueueDisplayPage />} />
        </Routes>
      </Suspense>
      </AppErrorBoundary>
      <Toaster />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
