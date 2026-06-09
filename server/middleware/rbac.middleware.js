import { getAuthUser } from './sessions.js';
import { getUserPermissions, logAudit } from './rbac.js';
import logger from '../logger.js';

/**
 * Middleware للتحقق من المستخدم المصرح
 */
export async function requireAuth(req, res, next) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.user = user;
    next();
  } catch (error) {
    logger.error({ error }, 'Auth middleware error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Middleware للتحقق من صلاحية معينة
 */
export function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const clinicId = req.params.clinicId || req.body.clinicId || req.query.clinicId;
      const permissions = await getUserPermissions(req.user.id, clinicId);

      if (!permissions.includes(permission)) {
        logger.warn(
          { userId: req.user.id, clinicId, permission, permissions },
          'Permission denied'
        );
        return res.status(403).json({ error: 'Permission denied' });
      }

      next();
    } catch (error) {
      logger.error({ error }, 'Permission check error');
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

/**
 * Middleware للتحقق من عدة صلاحيات (يحتاج واحدة على الأقل)
 */
export function requireAnyPermission(permissions) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const clinicId = req.params.clinicId || req.body.clinicId || req.query.clinicId;
      const userPermissions = await getUserPermissions(req.user.id, clinicId);

      const hasPermission = permissions.some(p => userPermissions.includes(p));
      if (!hasPermission) {
        logger.warn(
          { userId: req.user.id, clinicId, requiredPermissions: permissions },
          'No required permissions'
        );
        return res.status(403).json({ error: 'Permission denied' });
      }

      next();
    } catch (error) {
      logger.error({ error }, 'Permission check error');
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

/**
 * Middleware للتحقق من جميع الصلاحيات المطلوبة
 */
export function requireAllPermissions(permissions) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const clinicId = req.params.clinicId || req.body.clinicId || req.query.clinicId;
      const userPermissions = await getUserPermissions(req.user.id, clinicId);

      const allHave = permissions.every(p => userPermissions.includes(p));
      if (!allHave) {
        logger.warn(
          { userId: req.user.id, clinicId, requiredPermissions: permissions },
          'Not all permissions present'
        );
        return res.status(403).json({ error: 'Permission denied' });
      }

      next();
    } catch (error) {
      logger.error({ error }, 'Permission check error');
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

/**
 * Middleware لتسجيل الإجراءات في سجل التدقيق
 */
export function auditLog(resourceType) {
  return async (req, res, next) => {
    const originalJson = res.json;

    res.json = function (data) {
      // تسجيل فقط إذا كانت العملية ناجحة
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        const action = req.method === 'POST' ? 'CREATE' : req.method === 'PUT' ? 'UPDATE' : 'DELETE';
        const resourceId = req.params.id || req.body?.id || 'unknown';
        const clinicId = req.params.clinicId || req.body?.clinicId;

        logAudit(
          req.user.id,
          clinicId,
          action,
          resourceType,
          resourceId,
          null, // oldValues
          req.body, // newValues
          req
        ).catch(err => logger.error({ err }, 'Failed to log audit'));
      }

      return originalJson.call(this, data);
    };

    next();
  };
}

/**
 * Middleware لتعيين معرّف العيادة من الطلب
 */
export async function attachClinicId(req, res, next) {
  const clinicId = req.params.clinicId || req.body?.clinicId || req.query.clinicId;
  if (clinicId) {
    req.clinicId = clinicId;
  }
  next();
}

/**
 * Helper function للتحقق من الصلاحية داخل Route Handler
 */
export async function checkPermission(user, permission, clinicId) {
  const permissions = await getUserPermissions(user.id, clinicId);
  return permissions.includes(permission);
}
