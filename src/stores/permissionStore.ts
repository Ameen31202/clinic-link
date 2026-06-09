import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface PermissionStore {
  // الحالة
  permissions: string[];
  role: string | null;
  isLoading: boolean;
  error: string | null;

  // الدوال
  setPermissions: (permissions: string[]) => void;
  setRole: (role: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  isAdmin: () => boolean;
  isClinicAdmin: () => boolean;
  isDoctor: () => boolean;
  isReceptionist: () => boolean;
  isPatient: () => boolean;
  reset: () => void;
}

export const usePermissionStore = create<PermissionStore>()(
  devtools(
    persist(
      (set, get) => ({
        // الحالة الأولية
        permissions: [],
        role: null,
        isLoading: false,
        error: null,

        // تحديث الصلاحيات
        setPermissions: (permissions) => {
          set({ permissions, error: null });
        },

        // تحديث الدور
        setRole: (role) => {
          set({ role, error: null });
        },

        // تحديث حالة التحميل
        setLoading: (isLoading) => {
          set({ isLoading });
        },

        // تحديث رسالة الخطأ
        setError: (error) => {
          set({ error });
        },

        // التحقق من وجود صلاحية واحدة
        hasPermission: (permission) => {
          const { permissions } = get();
          return permissions.includes(permission);
        },

        // التحقق من وجود أي صلاحية من مجموعة
        hasAnyPermission: (requiredPermissions) => {
          const { permissions } = get();
          return requiredPermissions.some(p => permissions.includes(p));
        },

        // التحقق من وجود جميع الصلاحيات
        hasAllPermissions: (requiredPermissions) => {
          const { permissions } = get();
          return requiredPermissions.every(p => permissions.includes(p));
        },

        // التحقق من كون المستخدم admin
        isAdmin: () => {
          const { role } = get();
          return role === 'admin';
        },

        // التحقق من كون المستخدم clinic_admin
        isClinicAdmin: () => {
          const { role } = get();
          return role === 'clinic_admin';
        },

        // التحقق من كون المستخدم doctor
        isDoctor: () => {
          const { role } = get();
          return role === 'doctor';
        },

        // التحقق من كون المستخدم receptionist
        isReceptionist: () => {
          const { role } = get();
          return role === 'receptionist';
        },

        // التحقق من كون المستخدم patient
        isPatient: () => {
          const { role } = get();
          return role === 'patient';
        },

        // إعادة تعيين الحالة
        reset: () => {
          set({
            permissions: [],
            role: null,
            isLoading: false,
            error: null,
          });
        },
      }),
      {
        name: 'permission-store', // اسم المفتاح في localStorage
        partialize: (state) => ({
          permissions: state.permissions,
          role: state.role,
        }), // حفظ فقط الصلاحيات والدور
      }
    ),
    { name: 'PermissionStore' }
  )
);

export default usePermissionStore;
