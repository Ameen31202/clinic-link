import { useQuery, useMutation } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import axios from 'axios';

/**
 * Hook للحصول على صلاحيات المستخدم الحالي
 */
export function usePermissions(clinicId = null) {
  const { data: permissions = [], isLoading, error } = useQuery({
    queryKey: ['permissions', clinicId],
    queryFn: async () => {
      const response = await axios.get('/api/auth/permissions', {
        params: { clinicId },
      });
      return response.data.permissions || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  const hasPermission = useCallback(
    (permission) => permissions.includes(permission),
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (permissionList) => permissionList.some(p => permissions.includes(p)),
    [permissions]
  );

  const hasAllPermissions = useCallback(
    (permissionList) => permissionList.every(p => permissions.includes(p)),
    [permissions]
  );

  return {
    permissions,
    isLoading,
    error,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}

/**
 * Hook للحصول على دور المستخدم
 */
export function useUserRole(clinicId = null) {
  const { data: role = null, isLoading, error } = useQuery({
    queryKey: ['userRole', clinicId],
    queryFn: async () => {
      const response = await axios.get('/api/auth/role', {
        params: { clinicId },
      });
      return response.data.role;
    },
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
  });

  const isAdmin = role === 'admin';
  const isClinicAdmin = role === 'clinic_admin';
  const isDoctor = role === 'doctor';
  const isReceptionist = role === 'receptionist';
  const isPatient = role === 'patient';

  return {
    role,
    isLoading,
    error,
    isAdmin,
    isClinicAdmin,
    isDoctor,
    isReceptionist,
    isPatient,
  };
}

/**
 * Component للتحقق الشرطي من الصلاحيات
 */
export function PermissionGate({ permission = null, permissions = null, require = 'any', children, fallback = null }) {
  const { hasPermission, hasAnyPermission, hasAllPermissions, isLoading } = usePermissions();

  if (isLoading) {
    return fallback || null;
  }

  let hasAccess = false;

  if (permission) {
    hasAccess = hasPermission(permission);
  } else if (permissions) {
    if (require === 'all') {
      hasAccess = hasAllPermissions(permissions);
    } else {
      hasAccess = hasAnyPermission(permissions);
    }
  }

  return hasAccess ? children : fallback;
}

/**
 * Component للتحقق الشرطي من الدور
 */
export function RoleGate({ role = null, roles = null, require = 'any', children, fallback = null }) {
  const { role: userRole, isLoading } = useUserRole();

  if (isLoading) {
    return fallback || null;
  }

  let hasAccess = false;

  if (role) {
    hasAccess = userRole === role;
  } else if (roles) {
    if (require === 'all') {
      hasAccess = roles.every(r => userRole === r);
    } else {
      hasAccess = roles.some(r => userRole === r);
    }
  }

  return hasAccess ? children : fallback;
}

/**
 * Hook لتحديث الصلاحيات (مثل عند تغيير العيادة)
 */
export function usePermissionsRefresh() {
  const queryClient = useQueryClient();

  return useCallback(
    (clinicId) => {
      queryClient.invalidateQueries({ queryKey: ['permissions', clinicId] });
      queryClient.invalidateQueries({ queryKey: ['userRole', clinicId] });
    },
    [queryClient]
  );
}

/**
 * Hook للحصول على جميع البيانات المتعلقة بالصلاحيات والأدوار
 */
export function useAuthContext(clinicId = null) {
  const {
    permissions,
    isLoading: permLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  } = usePermissions(clinicId);

  const {
    role,
    isLoading: roleLoading,
    isAdmin,
    isClinicAdmin,
    isDoctor,
    isReceptionist,
    isPatient,
  } = useUserRole(clinicId);

  const isLoading = permLoading || roleLoading;

  return useMemo(() => ({
    // الصلاحيات
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,

    // الأدوار
    role,
    isAdmin,
    isClinicAdmin,
    isDoctor,
    isReceptionist,
    isPatient,

    // الحالة
    isLoading,
  }), [
    permissions,
    role,
    isLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isClinicAdmin,
    isDoctor,
    isReceptionist,
    isPatient,
  ]);
}

/**
 * استخدام في Component مثال:
 * 
 * function MyComponent() {
 *   const { hasPermission, role } = useAuthContext(clinicId);
 * 
 *   return (
 *     <>
 *       {hasPermission('view_patients') && <PatientsList />}
 *       
 *       <PermissionGate permission="create_patient">
 *         <CreatePatientButton />
 *       </PermissionGate>
 *       
 *       <RoleGate role="doctor">
 *         <DoctorSection />
 *       </RoleGate>
 *     </>
 *   );
 * }
 */
