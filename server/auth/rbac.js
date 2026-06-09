import { query } from '../db.js';
import logger from '../logger.js';
import { uuid } from '../utils.js';

/**
 * نظام الصلاحيات والأدوار (RBAC) المتقدم
 * 
 * الأدوار الرئيسية:
 * - ADMIN: صلاحيات كاملة على النظام والعيادات
 * - CLINIC_ADMIN: مدير العيادة - إدارة كاملة لعيادته
 * - DOCTOR: الطبيب - فقط مرضاه والملفات الطبية
 * - RECEPTIONIST: المستقبل - الحجز والتسجيل
 * - PATIENT: المريض - ملفه الشخصي فقط
 */

export const ROLES = {
  ADMIN: 'admin',
  CLINIC_ADMIN: 'clinic_admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  PATIENT: 'patient',
};

export const PERMISSIONS = {
  // إدارة العيادات
  CREATE_CLINIC: 'create_clinic',
  EDIT_CLINIC: 'edit_clinic',
  DELETE_CLINIC: 'delete_clinic',
  VIEW_CLINICS: 'view_clinics',

  // إدارة الأطباء
  CREATE_DOCTOR: 'create_doctor',
  EDIT_DOCTOR: 'edit_doctor',
  DELETE_DOCTOR: 'delete_doctor',
  VIEW_DOCTORS: 'view_doctors',
  MANAGE_SCHEDULE: 'manage_schedule',

  // إدارة المرضى
  CREATE_PATIENT: 'create_patient',
  EDIT_PATIENT: 'edit_patient',
  DELETE_PATIENT: 'delete_patient',
  VIEW_PATIENTS: 'view_patients',
  VIEW_PATIENT_RECORDS: 'view_patient_records',

  // إدارة المواعيد
  CREATE_APPOINTMENT: 'create_appointment',
  EDIT_APPOINTMENT: 'edit_appointment',
  CANCEL_APPOINTMENT: 'cancel_appointment',
  VIEW_APPOINTMENTS: 'view_appointments',

  // الملفات الطبية
  CREATE_PRESCRIPTION: 'create_prescription',
  EDIT_PRESCRIPTION: 'edit_prescription',
  VIEW_PRESCRIPTIONS: 'view_prescriptions',
  CREATE_MEDICAL_RECORD: 'create_medical_record',
  EDIT_MEDICAL_RECORD: 'edit_medical_record',
  VIEW_MEDICAL_RECORDS: 'view_medical_records',

  // المالية
  VIEW_INVOICES: 'view_invoices',
  CREATE_INVOICE: 'create_invoice',
  VIEW_PAYMENTS: 'view_payments',
  VIEW_ANALYTICS: 'view_analytics',

  // الإدارة
  MANAGE_USERS: 'manage_users',
  MANAGE_ROLES: 'manage_roles',
  VIEW_AUDIT_LOG: 'view_audit_log',
  VIEW_SETTINGS: 'view_settings',
  EDIT_SETTINGS: 'edit_settings',
};

// تعريف دقيق للصلاحيات لكل دور
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: Object.values(PERMISSIONS),

  [ROLES.CLINIC_ADMIN]: [
    PERMISSIONS.EDIT_CLINIC,
    PERMISSIONS.VIEW_CLINICS,
    PERMISSIONS.CREATE_DOCTOR,
    PERMISSIONS.EDIT_DOCTOR,
    PERMISSIONS.DELETE_DOCTOR,
    PERMISSIONS.VIEW_DOCTORS,
    PERMISSIONS.MANAGE_SCHEDULE,
    PERMISSIONS.CREATE_PATIENT,
    PERMISSIONS.EDIT_PATIENT,
    PERMISSIONS.VIEW_PATIENTS,
    PERMISSIONS.VIEW_PATIENT_RECORDS,
    PERMISSIONS.CREATE_APPOINTMENT,
    PERMISSIONS.EDIT_APPOINTMENT,
    PERMISSIONS.CANCEL_APPOINTMENT,
    PERMISSIONS.VIEW_APPOINTMENTS,
    PERMISSIONS.VIEW_PRESCRIPTIONS,
    PERMISSIONS.VIEW_MEDICAL_RECORDS,
    PERMISSIONS.VIEW_INVOICES,
    PERMISSIONS.CREATE_INVOICE,
    PERMISSIONS.VIEW_PAYMENTS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.VIEW_AUDIT_LOG,
    PERMISSIONS.VIEW_SETTINGS,
    PERMISSIONS.EDIT_SETTINGS,
  ],

  [ROLES.DOCTOR]: [
    PERMISSIONS.VIEW_PATIENTS,
    PERMISSIONS.VIEW_PATIENT_RECORDS,
    PERMISSIONS.VIEW_APPOINTMENTS,
    PERMISSIONS.CREATE_PRESCRIPTION,
    PERMISSIONS.EDIT_PRESCRIPTION,
    PERMISSIONS.VIEW_PRESCRIPTIONS,
    PERMISSIONS.CREATE_MEDICAL_RECORD,
    PERMISSIONS.EDIT_MEDICAL_RECORD,
    PERMISSIONS.VIEW_MEDICAL_RECORDS,
    PERMISSIONS.MANAGE_SCHEDULE,
  ],

  [ROLES.RECEPTIONIST]: [
    PERMISSIONS.CREATE_PATIENT,
    PERMISSIONS.EDIT_PATIENT,
    PERMISSIONS.VIEW_PATIENTS,
    PERMISSIONS.CREATE_APPOINTMENT,
    PERMISSIONS.EDIT_APPOINTMENT,
    PERMISSIONS.CANCEL_APPOINTMENT,
    PERMISSIONS.VIEW_APPOINTMENTS,
    PERMISSIONS.VIEW_INVOICES,
    PERMISSIONS.CREATE_INVOICE,
  ],

  [ROLES.PATIENT]: [
    PERMISSIONS.VIEW_APPOINTMENTS,
    PERMISSIONS.CREATE_APPOINTMENT,
    PERMISSIONS.VIEW_PRESCRIPTIONS,
    PERMISSIONS.VIEW_MEDICAL_RECORDS,
  ],
};

/**
 * إنشء جداول RBAC
 */
export async function ensureRBACTables() {
  // جدول الأدوار المخصصة
  await query(`CREATE TABLE IF NOT EXISTS user_roles (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    clinic_id CHAR(36) NULL,
    role VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_user_clinic_role (user_id, clinic_id, role),
    KEY idx_user_id (user_id),
    KEY idx_clinic_id (clinic_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // جدول الصلاحيات المخصصة (للصلاحيات الإضافية)
  await query(`CREATE TABLE IF NOT EXISTS user_permissions (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    clinic_id CHAR(36) NULL,
    permission VARCHAR(100) NOT NULL,
    granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    granted_by CHAR(36) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY unique_user_permission (user_id, clinic_id, permission),
    KEY idx_user_id (user_id),
    KEY idx_clinic_id (clinic_id),
    CONSTRAINT fk_user_permissions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_permissions_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_permissions_granted_by FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // جدول سجل التدقيق (Audit Log)
  await query(`CREATE TABLE IF NOT EXISTS audit_logs (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    clinic_id CHAR(36) NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100) NOT NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_user_id (user_id),
    KEY idx_clinic_id (clinic_id),
    KEY idx_created_at (created_at),
    KEY idx_action (action),
    CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_audit_logs_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
}

/**
 * إضافة دور للمستخدم في عيادة معينة
 */
export async function addUserRole(userId, clinicId, role) {
  if (!Object.values(ROLES).includes(role)) {
    throw new Error(`Invalid role: ${role}`);
  }

  await ensureRBACTables();
  const id = uuid();
  await query(
    `INSERT INTO user_roles (id, user_id, clinic_id, role) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE updated_at = NOW()`,
    [id, userId, clinicId, role]
  );

  logger.info({ userId, clinicId, role }, 'User role added');
  return id;
}

/**
 * الحصول على أدوار المستخدم في عيادة معينة
 */
export async function getUserRoles(userId, clinicId = null) {
  await ensureRBACTables();

  const sql = `
    SELECT role FROM user_roles
    WHERE user_id = ? ${clinicId ? 'AND clinic_id = ?' : ''}
  `;
  const params = [userId];
  if (clinicId) params.push(clinicId);

  const rows = await query(sql, params);
  return rows.map(r => r.role);
}

/**
 * الحصول على جميع الصلاحيات للمستخدم (من الأدوار + الصلاحيات المخصصة)
 */
export async function getUserPermissions(userId, clinicId = null) {
  await ensureRBACTables();

  // الحصول على الأدوار
  const roles = await getUserRoles(userId, clinicId);
  let permissions = new Set();

  // إضافة الصلاحيات من الأدوار
  roles.forEach(role => {
    if (ROLE_PERMISSIONS[role]) {
      ROLE_PERMISSIONS[role].forEach(p => permissions.add(p));
    }
  });

  // إضافة الصلاحيات المخصصة
  const sql = `
    SELECT DISTINCT permission FROM user_permissions
    WHERE user_id = ? ${clinicId ? 'AND clinic_id = ?' : 'AND clinic_id IS NULL'}
  `;
  const params = [userId];
  if (clinicId) params.push(clinicId);

  const rows = await query(sql, params);
  rows.forEach(r => permissions.add(r.permission));

  return Array.from(permissions);
}

/**
 * التحقق من وجود صلاحية معينة
 */
export async function hasPermission(userId, permission, clinicId = null) {
  const permissions = await getUserPermissions(userId, clinicId);
  return permissions.includes(permission);
}

/**
 * إزالة دور المستخدم
 */
export async function removeUserRole(userId, clinicId, role) {
  await ensureRBACTables();
  await query(
    `DELETE FROM user_roles WHERE user_id = ? AND clinic_id = ? AND role = ?`,
    [userId, clinicId, role]
  );

  logger.info({ userId, clinicId, role }, 'User role removed');
}

/**
 * تسجيل إجراء في سجل التدقيق
 */
export async function logAudit(userId, clinicId, action, resourceType, resourceId, oldValues = null, newValues = null, req = null) {
  await ensureRBACTables();

  const id = uuid();
  await query(
    `INSERT INTO audit_logs (id, user_id, clinic_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      clinicId,
      action,
      resourceType,
      resourceId,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      req ? req.ip : null,
      req ? req.headers['user-agent'] : null,
    ]
  );

  return id;
}

/**
 * الحصول على سجل التدقيق
 */
export async function getAuditLog(clinicId, filters = {}) {
  await ensureRBACTables();

  let sql = `SELECT * FROM audit_logs WHERE 1=1`;
  const params = [];

  if (clinicId) {
    sql += ` AND clinic_id = ?`;
    params.push(clinicId);
  }

  if (filters.userId) {
    sql += ` AND user_id = ?`;
    params.push(filters.userId);
  }

  if (filters.action) {
    sql += ` AND action = ?`;
    params.push(filters.action);
  }

  if (filters.startDate) {
    sql += ` AND created_at >= ?`;
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    sql += ` AND created_at <= ?`;
    params.push(filters.endDate);
  }

  sql += ` ORDER BY created_at DESC LIMIT 500`;

  return query(sql, params);
}

/**
 * الحصول على معلومات الدور مع الصلاحيات
 */
export function getRoleInfo(role) {
  return {
    role,
    permissions: ROLE_PERMISSIONS[role] || [],
    permissionCount: (ROLE_PERMISSIONS[role] || []).length,
  };
}
