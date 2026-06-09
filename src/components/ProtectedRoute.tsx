import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePermissionStore } from '../stores/permissionStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  permission?: string;
  permissions?: string[];
  require?: 'any' | 'all';
  fallback?: React.ReactNode;
}

/**
 * Component لحماية الراوتات بناءً على الصلاحيات
 * 
 * مثال:
 * <ProtectedRoute permission="view_patients">
 *   <PatientPage />
 * </ProtectedRoute>
 */
export function ProtectedRoute({
  children,
  permission,
  permissions = [],
  require = 'any',
  fallback,
}: ProtectedRouteProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions, role, isLoading } = usePermissionStore();

  if (isLoading) {
    return <div>جاري التحميل...</div>;
  }

  let hasAccess = false;

  if (permission) {
    hasAccess = hasPermission(permission);
  } else if (permissions.length > 0) {
    if (require === 'all') {
      hasAccess = hasAllPermissions(permissions);
    } else {
      hasAccess = hasAnyPermission(permissions);
    }
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return <Navigate to="/access-denied" replace />;
  }

  return <>{children}</>;
}

interface RoleProtectedRouteProps {
  children: React.ReactNode;
  role?: string;
  roles?: string[];
  require?: 'any' | 'all';
  fallback?: React.ReactNode;
}

/**
 * Component لحماية الراوتات بناءً على الدور
 * 
 * مثال:
 * <RoleProtectedRoute role="doctor">
 *   <DoctorDashboard />
 * </RoleProtectedRoute>
 */
export function RoleProtectedRoute({
  children,
  role,
  roles = [],
  require = 'any',
  fallback,
}: RoleProtectedRouteProps) {
  const { role: userRole, isLoading } = usePermissionStore();

  if (isLoading) {
    return <div>جاري التحميل...</div>;
  }

  let hasAccess = false;

  if (role) {
    hasAccess = userRole === role;
  } else if (roles.length > 0) {
    if (require === 'all') {
      hasAccess = roles.every(r => userRole === r);
    } else {
      hasAccess = roles.some(r => userRole === r);
    }
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return <Navigate to="/access-denied" replace />;
  }

  return <>{children}</>;
}

/**
 * Conditional Component يظهر المحتوى فقط إذا كانت الصلاحية موجودة
 */
export function ConditionalRender({
  permission,
  permissions = [],
  require = 'any',
  children,
}: {
  permission?: string;
  permissions?: string[];
  require?: 'any' | 'all';
  children: React.ReactNode;
}) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissionStore();

  let hasAccess = false;

  if (permission) {
    hasAccess = hasPermission(permission);
  } else if (permissions.length > 0) {
    if (require === 'all') {
      hasAccess = hasAllPermissions(permissions);
    } else {
      hasAccess = hasAnyPermission(permissions);
    }
  }

  return hasAccess ? <>{children}</> : null;
}

/**
 * Conditional Component يظهر المحتوى فقط إذا كان الدور معينًا
 */
export function RoleConditionalRender({
  role,
  roles = [],
  require = 'any',
  children,
}: {
  role?: string;
  roles?: string[];
  require?: 'any' | 'all';
  children: React.ReactNode;
}) {
  const { role: userRole } = usePermissionStore();

  let hasAccess = false;

  if (role) {
    hasAccess = userRole === role;
  } else if (roles.length > 0) {
    if (require === 'all') {
      hasAccess = roles.every(r => userRole === r);
    } else {
      hasAccess = roles.some(r => userRole === r);
    }
  }

  return hasAccess ? <>{children}</> : null;
}

export default ProtectedRoute;
