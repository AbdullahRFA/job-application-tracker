import { NextFunction, Request, Response } from 'express';
import { Prisma, RoleName, ShareCategory, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logAudit } from '../services/activityService';
import { getSystemSettings, updateSystemSettings } from '../services/settingsService';
import { toCsv } from '../utils/csv';
import {
  adminRecordsQuerySchema,
  adminSharesQuerySchema,
  adminToggleShareSchema,
  assignUserRoleSchema,
  listUsersQuerySchema,
  paginationQuerySchema,
  updateRolePermissionsSchema,
  updateSystemSettingsSchema,
  updateUserStatusSchema,
  updateUserTrackersSchema,
  visitorAnalyticsQuerySchema,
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
      verifiedUsers,
      newRegistrations,
      techCount,
      govtCount,
      universityCount,
      bankCount,
      ngoCount,
      corporateCount,
      defenseCount,
      healthcareCount,
      rmgCount,
      autonomousCount,
      mediaAviationCount,
      researchCount,
      totalShareLinks,
      activeShareLinks,
      totalShareConnections,
      totalWebsiteVisits,
      visitsLast7Days,
      uniqueVisitorGroups,
      loggedInUsersCount,
      recentActivities,
      userPreferencesRows,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null, status: UserStatus.ACTIVE } }),
      prisma.user.count({ where: { deletedAt: null, status: UserStatus.SUSPENDED } }),
      prisma.user.count({ where: { deletedAt: null, isEmailVerified: true } }),
      prisma.user.count({ where: { deletedAt: null, createdAt: { gte: sevenDaysAgo } } }),
      prisma.application.count(),
      prisma.govtJobApplication.count(),
      prisma.universityJobApplication.count(),
      prisma.bankJobApplication.count(),
      prisma.ngoJobApplication.count(),
      prisma.corporateJobApplication.count(),
      prisma.defenseJobApplication.count(),
      prisma.healthcareJobApplication.count(),
      prisma.rmgJobApplication.count(),
      prisma.autonomousJobApplication.count(),
      prisma.mediaAviationJobApplication.count(),
      prisma.researchApplication.count(),
      prisma.shareLink.count(),
      prisma.shareLink.count({ where: { isActive: true } }),
      prisma.shareConnection.count(),
      prisma.siteVisit.count(),
      prisma.siteVisit.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.siteVisit.groupBy({ by: ['visitorKey'] }),
      prisma.user.count({ where: { deletedAt: null, lastLoginAt: { not: null } } }),
      prisma.activityLog.findMany({
        where: { timestamp: { gte: fourteenDaysAgo } },
        select: { actionType: true, timestamp: true },
      }),
      prisma.user.findMany({
        where: { deletedAt: null },
        select: { enabledTrackers: true },
      }),
    ]);

    const trackerBreakdown = [
      { category: ShareCategory.TECH, label: 'Technical Jobs', count: techCount },
      { category: ShareCategory.GOVT, label: 'Govt Jobs (BD)', count: govtCount },
      { category: ShareCategory.UNIVERSITY, label: 'University Jobs', count: universityCount },
      { category: ShareCategory.BANK, label: 'Bank Jobs', count: bankCount },
      { category: ShareCategory.NGO, label: 'NGO / INGO / UN', count: ngoCount },
      { category: ShareCategory.CORPORATE, label: 'Corporate / MNC', count: corporateCount },
      { category: ShareCategory.DEFENSE, label: 'Defense & Forces', count: defenseCount },
      { category: ShareCategory.HEALTHCARE, label: 'Healthcare & Pharma', count: healthcareCount },
      { category: ShareCategory.RMG, label: 'RMG & Textile', count: rmgCount },
      { category: ShareCategory.AUTONOMOUS, label: 'Autonomous & Utility', count: autonomousCount },
      { category: ShareCategory.MEDIA_AVIATION, label: 'Media, Aviation & Hotel', count: mediaAviationCount },
      { category: ShareCategory.RESEARCH, label: 'Research, Thesis & PhD', count: researchCount },
    ];

    const totalAllRecords = trackerBreakdown.reduce((sum, item) => sum + item.count, 0);

    const purposeCounts = new Map<ShareCategory, number>();
    for (const u of userPreferencesRows) {
      for (const cat of u.enabledTrackers) {
        purposeCounts.set(cat, (purposeCounts.get(cat) ?? 0) + 1);
      }
    }
    const userPurposeStats = trackerBreakdown.map((t) => ({
      category: t.category,
      label: t.label,
      usersEnabled: purposeCounts.get(t.category) ?? 0,
    }));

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
          verifiedUsers,
          unverifiedUsers: totalUsers - verifiedUsers,
          newRegistrationsLast7Days: newRegistrations,
          totalApplications: techCount,
          totalAllRecords,
          totalShareLinks,
          activeShareLinks,
          totalShareConnections,
          totalWebsiteVisits,
          uniqueWebsiteVisitors: uniqueVisitorGroups.length,
          visitsLast7Days,
          loggedInUsersCount,
        },
        trackerBreakdown,
        userPurposeStats,
        loginTrends,
        featureUsage,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getVisitorAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = visitorAnalyticsQuerySchema.parse(req.query);
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = null;

    if (query.range === 'current_month') {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      end = now;
    } else if (query.range === 'last_month') {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
    } else if (query.range === 'last_6_months') {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6, now.getUTCDate(), 0, 0, 0, 0));
      end = now;
    } else if (query.range === 'last_1_year') {
      start = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
      end = now;
    } else if (query.range === 'custom') {
      if (!query.startDate || !query.endDate) {
        throw new AppError('Both startDate and endDate are required for custom range', 400);
      }
      start = new Date(`${query.startDate}T00:00:00.000Z`);
      end = new Date(`${query.endDate}T23:59:59.999Z`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new AppError('Invalid custom startDate or endDate', 400);
      }
      if (start.getTime() > end.getTime()) {
        throw new AppError('startDate must be before or equal to endDate', 400);
      }
    }

    const where: Prisma.SiteVisitWhereInput =
      start && end ? { createdAt: { gte: start, lte: end } } : {};

    const [totalVisits, signedInVisits, uniqueVisitorGroups, visits] = await Promise.all([
      prisma.siteVisit.count({ where }),
      prisma.siteVisit.count({ where: { ...where, userId: { not: null } } }),
      prisma.siteVisit.groupBy({ by: ['visitorKey'], where }),
      prisma.siteVisit.findMany({
        where,
        select: { createdAt: true, visitorKey: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const useMonthlyBuckets =
      query.range === 'all_time' || query.range === 'last_6_months' || query.range === 'last_1_year';
    const bucketMap = new Map<string, { period: string; visits: number; visitors: Set<string> }>();

    for (const v of visits) {
      const iso = v.createdAt.toISOString();
      const key = useMonthlyBuckets ? iso.slice(0, 7) : iso.slice(0, 10);
      const bucket = bucketMap.get(key) ?? { period: key, visits: 0, visitors: new Set<string>() };
      bucket.visits += 1;
      bucket.visitors.add(v.visitorKey);
      bucketMap.set(key, bucket);
    }

    const timeline = Array.from(bucketMap.values())
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((b) => ({
        period: b.period,
        visits: b.visits,
        uniqueVisitors: b.visitors.size,
      }));

    res.status(200).json({
      success: true,
      data: {
        range: query.range,
        startDate: start ? start.toISOString() : null,
        endDate: end ? end.toISOString() : null,
        totalVisits,
        uniqueVisitors: uniqueVisitorGroups.length,
        signedInVisits,
        anonymousVisits: totalVisits - signedInVisits,
        timeline,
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
          enabledTrackers: true,
          _count: {
            select: {
              applications: true,
              govtJobs: true,
              universityJobs: true,
              bankJobs: true,
              ngoJobs: true,
              corporateJobs: true,
              defenseJobs: true,
              healthcareJobs: true,
              rmgJobs: true,
              autonomousJobs: true,
              mediaAviationJobs: true,
              researchApps: true,
              shareLinks: true,
            },
          },
        },
      }),
    ]);

    const enrichedUsers = users.map((u) => {
      const c = u._count;
      const totalRecords =
        c.applications +
        c.govtJobs +
        c.universityJobs +
        c.bankJobs +
        c.ngoJobs +
        c.corporateJobs +
        c.defenseJobs +
        c.healthcareJobs +
        c.rmgJobs +
        c.autonomousJobs +
        c.mediaAviationJobs +
        c.researchApps;
      return { ...u, totalRecords };
    });

    res.status(200).json({
      success: true,
      data: {
        items: enrichedUsers,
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

export async function unlockUserAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) throw new AppError('User not found', 404);

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { failedLoginAttempts: 0, lockedUntil: null },
      select: { id: true, email: true, failedLoginAttempts: true, lockedUntil: true },
    });

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_USER_UNLOCK',
      targetId: targetUserId,
      details: { email: existing.email },
    });

    res.status(200).json({
      success: true,
      message: `Unlocked account for ${existing.email}`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyUserEmailByAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) throw new AppError('User not found', 404);

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { isEmailVerified: true },
      select: { id: true, email: true, isEmailVerified: true },
    });

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_USER_VERIFY_EMAIL',
      targetId: targetUserId,
      details: { email: existing.email },
    });

    res.status(200).json({
      success: true,
      message: `Verified email for ${existing.email}`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserTrackersByAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const { enabledTrackers } = updateUserTrackersSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) throw new AppError('User not found', 404);

    const uniqueTrackers = Array.from(new Set(enabledTrackers));
    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { enabledTrackers: uniqueTrackers },
      select: { id: true, email: true, enabledTrackers: true },
    });

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_USER_TRACKERS_UPDATE',
      targetId: targetUserId,
      details: { email: existing.email, enabledTrackers: uniqueTrackers },
    });

    res.status(200).json({
      success: true,
      message: `Updated workspace trackers for ${existing.email}`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUserByAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    if (targetUserId === req.user!.id) {
      throw new AppError('Super Admin cannot delete their own account from the console', 400);
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) throw new AppError('User not found', 404);

    await prisma.user.delete({ where: { id: targetUserId } });

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_USER_DELETE',
      targetId: targetUserId,
      details: { email: existing.email, role: existing.role },
    });

    res.status(200).json({
      success: true,
      message: `Deleted user ${existing.email}`,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllShareLinksAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = adminSharesQuerySchema.parse(req.query);
    const where: Prisma.ShareLinkWhereInput = {};
    if (query.category) where.category = query.category;
    if (query.isActive === 'true') where.isActive = true;
    if (query.isActive === 'false') where.isActive = false;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { token: { contains: query.search, mode: 'insensitive' } },
        { owner: { email: { contains: query.search, mode: 'insensitive' } } },
        { owner: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.shareLink.count({ where }),
      prisma.shareLink.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          _count: { select: { connections: true } },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items,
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

export async function toggleShareLinkAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const shareId = String(req.params.id);
    const { isActive } = adminToggleShareSchema.parse(req.body);
    const existing = await prisma.shareLink.findUnique({ where: { id: shareId } });
    if (!existing) throw new AppError('Share link not found', 404);

    const updated = await prisma.shareLink.update({
      where: { id: shareId },
      data: { isActive },
    });

    await logAudit({
      adminId: req.user!.id,
      action: isActive ? 'ADMIN_SHARE_RESTORE' : 'ADMIN_SHARE_REVOKE',
      targetId: shareId,
      details: { category: existing.category, ownerId: existing.ownerId },
    });

    res.status(200).json({
      success: true,
      message: isActive ? 'Share link reactivated' : 'Share link revoked',
      data: { shareLink: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteShareLinkAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const shareId = String(req.params.id);
    const existing = await prisma.shareLink.findUnique({ where: { id: shareId } });
    if (!existing) throw new AppError('Share link not found', 404);

    await prisma.shareLink.delete({ where: { id: shareId } });

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_SHARE_DELETE',
      targetId: shareId,
      details: { category: existing.category, ownerId: existing.ownerId },
    });

    res.status(200).json({
      success: true,
      message: 'Share link deleted',
    });
  } catch (err) {
    next(err);
  }
}

export interface AdminRecordSummary {
  id: string;
  category: ShareCategory;
  title: string;
  organization: string;
  status: string;
  closingDate: Date;
  createdAt: Date;
  user: { id: string; name: string; email: string };
}

export async function listTrackerRecordsAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = adminRecordsQuerySchema.parse(req.query);
    const skip = (query.page - 1) * query.limit;
    const take = query.limit;
    const search = query.search;
    const userSelect = { select: { id: true, name: true, email: true } };

    let total = 0;
    let items: AdminRecordSummary[] = [];

    switch (query.category) {
      case ShareCategory.TECH: {
        const where: Prisma.ApplicationWhereInput = search
          ? {
              OR: [
                { companyName: { contains: search, mode: 'insensitive' } },
                { jobRole: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.application.count({ where }),
          prisma.application.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.TECH,
          title: r.jobRole,
          organization: r.companyName,
          status: r.status,
          closingDate: r.deadline,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.GOVT: {
        const where: Prisma.GovtJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { ministryOrDept: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.govtJobApplication.count({ where }),
          prisma.govtJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.GOVT,
          title: r.postName,
          organization: r.ministryOrDept,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.UNIVERSITY: {
        const where: Prisma.UniversityJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { universityName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.universityJobApplication.count({ where }),
          prisma.universityJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.UNIVERSITY,
          title: r.postName,
          organization: r.universityName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.BANK: {
        const where: Prisma.BankJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { bankName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.bankJobApplication.count({ where }),
          prisma.bankJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.BANK,
          title: r.postName,
          organization: r.bankName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.NGO: {
        const where: Prisma.NgoJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { organizationName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.ngoJobApplication.count({ where }),
          prisma.ngoJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.NGO,
          title: r.postName,
          organization: r.organizationName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.CORPORATE: {
        const where: Prisma.CorporateJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { companyName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.corporateJobApplication.count({ where }),
          prisma.corporateJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.CORPORATE,
          title: r.postName,
          organization: r.companyName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.DEFENSE: {
        const where: Prisma.DefenseJobApplicationWhereInput = search
          ? {
              OR: [
                { postOrCourseName: { contains: search, mode: 'insensitive' } },
                { forceName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.defenseJobApplication.count({ where }),
          prisma.defenseJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.DEFENSE,
          title: r.postOrCourseName,
          organization: r.forceName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.HEALTHCARE: {
        const where: Prisma.HealthcareJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { organizationName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.healthcareJobApplication.count({ where }),
          prisma.healthcareJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.HEALTHCARE,
          title: r.postName,
          organization: r.organizationName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.RMG: {
        const where: Prisma.RmgJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { companyName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.rmgJobApplication.count({ where }),
          prisma.rmgJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.RMG,
          title: r.postName,
          organization: r.companyName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.AUTONOMOUS: {
        const where: Prisma.AutonomousJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { organizationName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.autonomousJobApplication.count({ where }),
          prisma.autonomousJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.AUTONOMOUS,
          title: r.postName,
          organization: r.organizationName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.MEDIA_AVIATION: {
        const where: Prisma.MediaAviationJobApplicationWhereInput = search
          ? {
              OR: [
                { postName: { contains: search, mode: 'insensitive' } },
                { organizationName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.mediaAviationJobApplication.count({ where }),
          prisma.mediaAviationJobApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.MEDIA_AVIATION,
          title: r.postName,
          organization: r.organizationName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
      case ShareCategory.RESEARCH: {
        const where: Prisma.ResearchApplicationWhereInput = search
          ? {
              OR: [
                { projectTitle: { contains: search, mode: 'insensitive' } },
                { institutionName: { contains: search, mode: 'insensitive' } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {};
        const [c, rows] = await Promise.all([
          prisma.researchApplication.count({ where }),
          prisma.researchApplication.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: { user: userSelect } }),
        ]);
        total = c;
        items = rows.map((r) => ({
          id: r.id,
          category: ShareCategory.RESEARCH,
          title: r.projectTitle,
          organization: r.institutionName,
          status: r.status,
          closingDate: r.closingDate,
          createdAt: r.createdAt,
          user: r.user,
        }));
        break;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        items,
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

export async function deleteTrackerRecordAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const category = adminRecordsQuerySchema.shape.category.parse(req.params.category);
    const id = String(req.params.id);

    switch (category) {
      case ShareCategory.TECH:
        await prisma.application.delete({ where: { id } });
        break;
      case ShareCategory.GOVT:
        await prisma.govtJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.UNIVERSITY:
        await prisma.universityJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.BANK:
        await prisma.bankJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.NGO:
        await prisma.ngoJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.CORPORATE:
        await prisma.corporateJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.DEFENSE:
        await prisma.defenseJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.HEALTHCARE:
        await prisma.healthcareJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.RMG:
        await prisma.rmgJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.AUTONOMOUS:
        await prisma.autonomousJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.MEDIA_AVIATION:
        await prisma.mediaAviationJobApplication.delete({ where: { id } });
        break;
      case ShareCategory.RESEARCH:
        await prisma.researchApplication.delete({ where: { id } });
        break;
    }

    await logAudit({
      adminId: req.user!.id,
      action: 'ADMIN_RECORD_DELETE',
      targetId: id,
      details: { category },
    });

    res.status(200).json({
      success: true,
      message: `Deleted ${category} record`,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserProfileByAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetUserId = String(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isEmailVerified: true,
        avatarUrl: true,
        headline: true,
        bio: true,
        phone: true,
        skills: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        experienceSummary: true,
        locationName: true,
        locationLat: true,
        locationLng: true,
        enabledTrackers: true,
        emailRemindersOptIn: true,
        reminderLeadMinutes: true,
        aiOptIn: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        createdAt: true,
        lastLoginAt: true,
        _count: {
          select: {
            applications: true,
            govtJobs: true,
            universityJobs: true,
            bankJobs: true,
            ngoJobs: true,
            corporateJobs: true,
            defenseJobs: true,
            healthcareJobs: true,
            rmgJobs: true,
            autonomousJobs: true,
            mediaAviationJobs: true,
            researchApps: true,
            shareLinks: true,
            siteVisits: true,
          },
        },
      },
    });

    if (!user) throw new AppError('User not found', 404);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}
