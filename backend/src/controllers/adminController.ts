import { NextFunction, Request, Response } from 'express';
import { Prisma, RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logAudit } from '../services/activityService';
import { getSystemSettings, updateSystemSettings } from '../services/settingsService';
import { toCsv } from '../utils/csv';
import {
  assignUserRoleSchema,
  listUsersQuerySchema,
  paginationQuerySchema,
  updateRolePermissionsSchema,
  updateSystemSettingsSchema,
  updateUserStatusSchema,
} from '../validators/adminValidator';

export async function getAdminOverview(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      newRegistrations,
      totalApplications,
      recentActivities,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null, status: UserStatus.ACTIVE } }),
      prisma.user.count({ where: { deletedAt: null, status: UserStatus.SUSPENDED } }),
      prisma.user.count({ where: { deletedAt: null, createdAt: { gte: sevenDaysAgo } } }),
      prisma.application.count(),
      prisma.activityLog.findMany({
        where: { timestamp: { gte: fourteenDaysAgo } },
        select: { actionType: true, timestamp: true },
      }),
    ]);

    const loginTrendMap = new Map<string, { date: string; logins: number; failedLogins: number }>();
    const featureUsageMap = new Map<string, number>();

    for (const act of recentActivities) {
      featureUsageMap.set(act.actionType, (featureUsageMap.get(act.actionType) ?? 0) + 1);
      if (act.actionType === 'LOGIN' || act.actionType === 'LOGIN_FAILED' || act.actionType === 'ACCOUNT_LOCKED') {
        const day = act.timestamp.toISOString().slice(0, 10);
        const entry = loginTrendMap.get(day) ?? { date: day, logins: 0, failedLogins: 0 };
        if (act.actionType === 'LOGIN') {
          entry.logins++;
        } else {
          entry.failedLogins++;
        }
        loginTrendMap.set(day, entry);
      }
    }

    const loginTrends = Array.from(loginTrendMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const featureUsage = Array.from(featureUsageMap.entries())
      .map(([actionType, count]) => ({ actionType, count }))
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      success: true,
      data: {
        metrics: {
          totalUsers,
          activeUsers,
          suspendedUsers,
          newRegistrationsLast7Days: newRegistrations,
          totalApplications,
        },
        loginTrends,
        featureUsage,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = listUsersQuerySchema.parse(req.query);
    const where: Prisma.UserWhereInput = { deletedAt: null };

    if (query.role) where.role = query.role;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          isEmailVerified: true,
          failedLoginAttempts: true,
          lockedUntil: true,
          createdAt: true,
          lastLoginAt: true,
          _count: { select: { applications: true } },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: users,
        pagination: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserActivity(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const query = paginationQuerySchema.parse(req.query);

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const [total, logs] = await Promise.all([
      prisma.activityLog.count({ where: { userId: targetUserId } }),
      prisma.activityLog.findMany({
        where: { userId: targetUserId },
        orderBy: { timestamp: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        user,
        items: logs,
        pagination: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const { status, reason } = updateUserStatusSchema.parse(req.body);

    if (targetUserId === req.user!.id) {
      throw new AppError('You cannot suspend or deactivate your own account', 400);
    }

    const target = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target || target.deletedAt !== null) {
      throw new AppError('User not found', 404);
    }

    if (target.role === RoleName.SUPER_ADMIN && req.user!.role !== RoleName.SUPER_ADMIN) {
      throw new AppError('Forbidden: Admins cannot modify Super Admin accounts', 403);
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    await logAudit({
      adminId: req.user!.id,
      action: status === UserStatus.SUSPENDED ? 'SUSPEND_USER' : 'ACTIVATE_USER',
      targetId: targetUserId,
      details: { previousStatus: target.status, newStatus: status, reason: reason ?? null },
    });

    res.status(200).json({
      success: true,
      message: `User account ${status === UserStatus.SUSPENDED ? 'suspended' : 'reactivated'}`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = paginationQuerySchema.parse(req.query);
    const action = typeof req.query.action === 'string' && req.query.action ? req.query.action : undefined;
    const where: Prisma.AuditLogWhereInput = action ? { action } : {};

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          admin: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: logs,
        pagination: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getSuspiciousActivityAlerts(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [lockedUsers, recentSecurityEvents] = await Promise.all([
      prisma.user.findMany({
        where: {
          deletedAt: null,
          OR: [{ lockedUntil: { gt: now } }, { failedLoginAttempts: { gte: 3 } }],
        },
        select: {
          id: true,
          name: true,
          email: true,
          failedLoginAttempts: true,
          lockedUntil: true,
        },
      }),
      prisma.activityLog.findMany({
        where: {
          timestamp: { gte: last24Hours },
          actionType: { in: ['LOGIN_FAILED', 'ACCOUNT_LOCKED'] },
        },
        orderBy: { timestamp: 'desc' },
        take: 50,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        lockedOrAtRiskUsers: lockedUsers,
        recentSecurityEvents,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportLogsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const logType = req.query.type === 'activity' ? 'activity' : 'audit';

    if (logType === 'activity') {
      const logs = await prisma.activityLog.findMany({
        orderBy: { timestamp: 'desc' },
        take: 2000,
        include: { user: { select: { email: true } } },
      });

      const csv = toCsv(
        ['id', 'userId', 'userEmail', 'actionType', 'entity', 'ipAddress', 'timestamp', 'metadata'],
        logs.map((l) => [
          l.id,
          l.userId,
          l.user.email,
          l.actionType,
          l.entity,
          l.ipAddress ?? '',
          l.timestamp,
          l.metadata ? JSON.stringify(l.metadata) : '',
        ])
      );

      await logAudit({
        adminId: req.user!.id,
        action: 'EXPORT_ACTIVITY_LOGS',
        targetId: 'system',
        details: { count: logs.length },
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="activity-logs.csv"');
      res.status(200).send(csv);
      return;
    }

    const auditLogs = await prisma.auditLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 2000,
      include: { admin: { select: { email: true } } },
    });

    const csv = toCsv(
      ['id', 'adminId', 'adminEmail', 'action', 'targetId', 'timestamp', 'details'],
      auditLogs.map((l) => [
        l.id,
        l.adminId ?? '',
        l.admin?.email ?? '',
        l.action,
        l.targetId,
        l.timestamp,
        l.details ? JSON.stringify(l.details) : '',
      ])
    );

    await logAudit({
      adminId: req.user!.id,
      action: 'EXPORT_AUDIT_LOGS',
      targetId: 'system',
      details: { count: auditLogs.length },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function assignUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const { role } = assignUserRoleSchema.parse(req.body);

    if (targetUserId === req.user!.id) {
      throw new AppError('You cannot change your own role', 400);
    }

    const target = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target || target.deletedAt !== null) {
      throw new AppError('User not found', 404);
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { role },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    await logAudit({
      adminId: req.user!.id,
      action: 'ASSIGN_ROLE',
      targetId: targetUserId,
      details: { previousRole: target.role, newRole: role },
    });

    res.status(200).json({
      success: true,
      message: `Role updated to ${role}`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function listRolesAndPermissions(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [roles, permissions] = await Promise.all([
      prisma.role.findMany({
        include: { permissions: { select: { id: true, name: true, description: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.permission.findMany({ orderBy: { name: 'asc' } }),
    ]);

    res.status(200).json({
      success: true,
      data: { roles, permissions },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateRolePermissions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roleParam = String(req.params.roleName).toUpperCase() as RoleName;
    if (!Object.values(RoleName).includes(roleParam)) {
      throw new AppError('Invalid role name', 400);
    }

    const { permissions } = updateRolePermissionsSchema.parse(req.body);
    const updated = await prisma.role.update({
      where: { name: roleParam },
      data: {
        permissions: {
          set: permissions.map((name) => ({ name })),
        },
      },
      include: { permissions: { select: { id: true, name: true, description: true } } },
    });

    await logAudit({
      adminId: req.user!.id,
      action: 'UPDATE_ROLE_PERMISSIONS',
      targetId: roleParam,
      details: { permissions },
    });

    res.status(200).json({
      success: true,
      message: `Permissions updated for ${roleParam}`,
      data: { role: updated },
    });
  } catch (err) {
    next(err);
  }
}

export function getSettings(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: { settings: getSystemSettings() },
  });
}

export async function patchSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateSystemSettingsSchema.parse(req.body);
    const updated = updateSystemSettings(parsed);

    await logAudit({
      adminId: req.user!.id,
      action: 'UPDATE_SYSTEM_SETTINGS',
      targetId: 'system',
      details: parsed as Record<string, unknown>,
    });

    res.status(200).json({
      success: true,
      message: 'System settings updated',
      data: { settings: updated },
    });
  } catch (err) {
    next(err);
  }
}
