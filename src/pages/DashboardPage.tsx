import { Routes, Route } from 'react-router-dom';
import DashboardSidebar from '@/components/layout/DashboardSidebar';
import DashboardOverview from '@/components/features/DashboardOverview';
import AppointmentsList from '@/components/features/AppointmentsList';
import DoctorsList from '@/components/features/DoctorsList';
import ServicesList from '@/components/features/ServicesList';
import ContentEditor from '@/components/features/ContentEditor';
import AnalyticsPage from '@/components/features/AnalyticsPage';
import QueueManagement from '@/components/features/QueueManagement';
import SettingsPage from '@/components/features/SettingsPage';
import WhatsAppSettings from '@/components/features/WhatsAppSettings';

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen">
      <DashboardSidebar />
      <main className="flex-1 p-6 overflow-auto bg-background">
        <Routes>
          <Route index element={<DashboardOverview />} />
          <Route path="appointments" element={<AppointmentsList />} />
          <Route path="doctors" element={<DoctorsList />} />
          <Route path="services" element={<ServicesList />} />
          <Route path="content" element={<ContentEditor />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="queue" element={<QueueManagement />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="whatsapp" element={<WhatsAppSettings />} />
        </Routes>
      </main>
    </div>
  );
}
