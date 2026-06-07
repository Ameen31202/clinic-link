export interface DirectoryClinic {
  id: string;
  name: string;
  slug: string;
  specialty: string;
  country: string;
  city: string;
  phone: string;
  email: string;
  whatsapp: string;
  logoUrl: string;
  coverUrl: string;
  ratingAvg: number;
  ratingCount: number;
  doctorsCount: number;
  isOpen: boolean;
  description: string;
}

export const CLINIC_SPECIALTIES = [
  'طب عام',
  'طب أسنان',
  'طب جلدية',
  'طب عيون',
  'طب أطفال',
  'طب نساء وتوليد',
  'طب باطني',
  'جراحة عامة',
  'طب عظام',
  'طب نفسي',
  'تجميل',
  'حقن تجميلية',
];

export const COUNTRIES_CITIES: Record<string, string[]> = {
  'العراق': ['بغداد', 'البصرة', 'أربيل', 'النجف', 'كربلاء', 'الموصل', 'السليمانية', 'الحلة', 'كركوك', 'الناصرية', 'الديوانية', 'السماوة', 'العمارة', 'الكوت', 'الرمادي', 'دهوك', 'بعقوبة', 'تكريت'],
};

// No more mock clinics — directory is now loaded from the database
export const DIRECTORY_CLINICS: DirectoryClinic[] = [];
