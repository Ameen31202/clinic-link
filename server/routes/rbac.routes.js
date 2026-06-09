import express from 'express';
import { requireAuth, requirePermission } from '../middleware/rbac.middleware.js';
import {
  addUserRole,
  getUserRoles,
  getUserPermissions,
  removeUserRole,
  getAuditLog,
  getRoleInfo,
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
} from '../auth/rbac.js';
import logger from '../logger.js';
import { query } from '../db.js';

const router = express.Router();

/**
 * GET /api/auth/permissions
 * الحصول على صلاحيات المستخدم الحالي
 */
router.get('/permissions', requireAuth, async (req, res) => {
  try {
    const clinicId = req.query.clinicId || null;
    const permissions = await getUserPermissions(req.user.id, clinicId);

    res.json({
      permissions,
      permissionCount: permissions.length,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get user permissions');
    res.status(500).json({ error: 'Failed to get permissions' });
  }
});

/**
 * GET /api/auth/role
 * الحصول على دور المستخدم الحالي
 */
router.get('/role', requireAuth, async (req, res) => {
  try {
    const clinicId = req.query.clinicId || null;
    const roles = await getUserRoles(req.user.id, clinicId);

    if (roles.length === 0) {
      return res.json({ role: null });
    }

    // إرجاع الدور الأول (يمكن تحسينها لاختيار الأهم)
    const primaryRole = roles[0];
    const roleInfo = getRoleInfo(primaryRole);

    res.json({
      role: primaryRole,
      ...roleInfo,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get user role');
    res.status(500).json({ error: 'Failed to get role' });
  }
});

/**
 * POST /api/auth/roles/:userId
 * إضافة دور للمستخدم
 * يحتاج صلاحية: manage_roles
 */
router.post('/roles/:userId', requireAuth, requirePermission(PERMISSIONS.MANAGE_ROLES), async (req, res) => {
  try {
    const { userId } = req.params;
    const { clinicId, role } = req.body;

    if (!Object.values(ROLES).includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const roleId = await addUserRole(userId, clinicId || null, role);

    res.json({
      id: roleId,
      userId,
      clinicId,
      role,
      message: 'Role added successfully',
    });
  } catch (error) {
    logger.error({ error }, 'Failed to add user role');
    res.status(500).json({ error: 'Failed to add role' });
  }
});

/**
 * DELETE /api/auth/roles/:userId/:role
 * إزالة دور من المستخدم
 */
router.delete('/roles/:userId/:role', requireAuth, requirePermission(PERMISSIONS.MANAGE_ROLES), async (req, res) => {
  try {
    const { userId, role } = req.params;
    const { clinicId } = req.query;

    await removeUserRole(userId, clinicId || null, role);

    res.json({ message: 'Role removed successfully' });
  } catch (error) {
    logger.error({ error }, 'Failed to remove user role');
    res.status(500).json({ error: 'Failed to remove role' });
  }
});

/**
 * GET /api/auth/audit-log
 * الحصول على سجل التدقيق
 */
router.get('/audit-log', requireAuth, requirePermission(PERMISSIONS.VIEW_AUDIT_LOG), async (req, res) => {
  try {
    const clinicId = req.query.clinicId || null;
    const filters = {
      userId: req.query.userId,
      action: req.query.action,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };

    const logs = await getAuditLog(clinicId, filters);

    res.json({
      logs,
      count: logs.length,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get audit log');
    res.status(500).json({ error: 'Failed to get audit log' });
  }
});

/**
 * GET /api/auth/roles-info
 * الحصول على معلومات جميع الأدوار والصلاحيات المتاحة
 */
router.get('/roles-info', requireAuth, async (req, res) => {
  try {
    const rolesInfo = Object.values(ROLES).map(role => getRoleInfo(role));

    res.json({
      roles: rolesInfo,
      allPermissions: Object.values(PERMISSIONS),
      rolePermissions: ROLE_PERMISSIONS,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get roles info');
    res.status(500).json({ error: 'Failed to get roles info' });
  }
});

/**
 * GET /api/auth/user-roles/:userId
 * الحصول على أدوار مستخدم معين
 */
router.get('/user-roles/:userId', requireAuth, requirePermission(PERMISSIONS.MANAGE_ROLES), async (req, res) => {
  try {
    const { userId } = req.params;
    const clinicId = req.query.clinicId || null;

    const roles = await getUserRoles(userId, clinicId);
    const permissions = await getUserPermissions(userId, clinicId);

    res.json({
      userId,
      roles,
      permissions,
      roleCount: roles.length,
      permissionCount: permissions.length,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get user roles');
    res.status(500).json({ error: 'Failed to get user roles' });
  }
});

/**
 * GET /api/auth/clinic-users/:clinicId
 * الحصول على جميع المستخدمين في عيادة مع أدوارهم
 */
router.get('/clinic-users/:clinicId', requireAuth, requirePermission(PERMISSIONS.MANAGE_USERS), async (req, res) => {
  try {
    const { clinicId } = req.params;

    const rows = await query(
      `SELECT DISTINCT u.id, u.name, u.email, u.phone, u.status, ur.role
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id AND ur.clinic_id = ?
       WHERE ur.clinic_id = ? OR (u.id IN (SELECT user_id FROM user_roles WHERE role = 'admin'))
       ORDER BY u.name ASC`,
      [clinicId, clinicId]
    );

    res.json({
      users: rows,
      count: rows.length,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to get clinic users');
    res.status(500).json({ error: 'Failed to get clinic users' });
  }
});

export default router;
