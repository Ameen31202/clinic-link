import { registerHealthRoutes } from './health.routes.js';
import { registerAuthRoutes } from './auth.routes.js';
import { registerClinicRoutes } from './clinics.routes.js';
import { registerPatientPortalRoutes } from './patientPortal.routes.js';
import { registerServiceRoutes } from './services.routes.js';
import { registerDoctorRoutes } from './doctors.routes.js';
import { registerBookingOtpRoutes } from './bookingOtp.routes.js';
import { registerAppointmentRoutes } from './appointments.routes.js';
import { registerLiveQueueRoutes } from './liveQueue.routes.js';
import { registerAnalyticsRoutes } from './analytics.routes.js';
import { registerContentRoutes } from './content.routes.js';
import { registerAdminRoutes } from './admin.routes.js';
import { registerWhatsAppRoutes } from './whatsapp.routes.js';
import { registerQueueDisplayRoutes } from './queueDisplay.routes.js';
import { registerUploadRoutes } from './uploads.routes.js';

export function registerRoutes(app) {
  registerHealthRoutes(app);
  registerAuthRoutes(app);
  registerClinicRoutes(app);
  registerPatientPortalRoutes(app);
  registerServiceRoutes(app);
  registerDoctorRoutes(app);
  registerBookingOtpRoutes(app);
  registerAppointmentRoutes(app);
  registerLiveQueueRoutes(app);
  registerAnalyticsRoutes(app);
  registerContentRoutes(app);
  registerAdminRoutes(app);
  registerWhatsAppRoutes(app);
  registerQueueDisplayRoutes(app);
  registerUploadRoutes(app);
}
