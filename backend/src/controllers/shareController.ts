import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { SharePermission, ShareScope } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { enrichApplication } from './applicationController';
import { createShareSchema, updateShareSchema } from '../validators/shareValidator';
import { createApplicationSchema, updateApplicationSchema } from '../validators/applicationValidator';
import { logActivity } from '../services/activityService';

const PUBLIC_OWNER_SELECT = {
  id: true,
  name: true,
  avatarUrl: true,
  headline: true,
  bio: true,
  skills: true,
  linkedinUrl: true,
  githubUrl: true,
  portfolioUrl: true,
  locationName: true,
} as const;

export async function createShareLink(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.user!.id;
    const data = createShareSchema.parse(req.body);

    let connectApps: { id: string }[] = [];
    if (data.scope === ShareScope.SELECTED && data.applicationIds) {
      const owned = await prisma.application.findMany({
        where: { id: { in: data.applicationIds }, userId: ownerId },
        select: { id: true },
      });
      if (owned.length !== data.applicationIds.length) {
        throw new AppError('One or more selected applications do not exist or belong to you', 403);
      }
      connectApps = owned.map((a) => ({ id: a.id }));
    }

    const token = crypto.randomBytes(24).toString('hex');
    const created = await prisma.shareLink.create({
      data: {
        token,
        ownerId,
        title: data.title || null,
        scope: data.scope,
        permission: data.permission,
        ...(connectApps.length > 0 ? { applications: { connect: connectApps } } : {}),
      },
      include: {
        _count: { select: { applications: true, connections: true } },
      },
    });

    await logActivity({
      userId: ownerId,
      actionType: 'SHARE_CREATE',
      entity: 'ShareLink',
      metadata: { shareId: created.id, scope: created.scope, permission: created.permission },
    });

    res.status(201).json({
      success: true,
      message: 'Share link created successfully',
      data: { shareLink: created },
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyShareLinks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.user!.id;
    const links = await prisma.shareLink.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { applications: true, connections: true } },
        applications: { select: { id: true, companyName: true, jobRole: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: { items: links },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateShareLink(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.user!.id;
    const id = String(req.params.id);
    const data = updateShareSchema.parse(req.body);

    const existing = await prisma.shareLink.findUnique({ where: { id } });
    if (!existing) throw new AppError('Share link not found', 404);
    if (existing.ownerId !== ownerId) throw new AppError('Forbidden', 403);

    const updated = await prisma.shareLink.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.permission !== undefined ? { permission: data.permission } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.applicationIds !== undefined
          ? { applications: { set: data.applicationIds.map((appId) => ({ id: appId })) } }
          : {}),
      },
      include: {
        _count: { select: { applications: true, connections: true } },
      },
    });

    res.status(200).json({
      success: true,
      message: 'Share link updated',
      data: { shareLink: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteShareLink(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.shareLink.findUnique({ where: { id } });
    if (!existing) throw new AppError('Share link not found', 404);
    if (existing.ownerId !== ownerId) throw new AppError('Forbidden', 403);

    await prisma.shareLink.delete({ where: { id } });

    res.status(200).json({
      success: true,
      message: 'Share link deleted',
    });
  } catch (err) {
    next(err);
  }
}

export async function listSharedWithMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const viewerId = req.user!.id;
    const connections = await prisma.shareConnection.findMany({
      where: {
        viewerId,
        shareLink: { isActive: true },
      },
      orderBy: { lastAccessedAt: 'desc' },
      include: {
        owner: { select: PUBLIC_OWNER_SELECT },
        shareLink: {
          select: {
            id: true,
            token: true,
            title: true,
            scope: true,
            permission: true,
            createdAt: true,
            _count: { select: { applications: true } },
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: { items: connections },
    });
  } catch (err) {
    next(err);
  }
}

export async function listConnectedViewers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.user!.id;
    const connections = await prisma.shareConnection.findMany({
      where: {
        ownerId,
        shareLink: { isActive: true },
      },
      orderBy: { lastAccessedAt: 'desc' },
      include: {
        viewer: { select: PUBLIC_OWNER_SELECT },
        shareLink: {
          select: {
            id: true,
            token: true,
            title: true,
            scope: true,
            permission: true,
            visitCount: true,
            createdAt: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: { items: connections },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicShare(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await prisma.shareLink.findUnique({
      where: { token },
      include: {
        owner: { select: PUBLIC_OWNER_SELECT },
        applications: { orderBy: { deadline: 'asc' } },
      },
    });

    if (!shareLink || !shareLink.isActive) {
      throw new AppError('This share link is invalid or has been revoked', 404);
    }

    const isOwner = Boolean(req.user && req.user.id === shareLink.ownerId);
    let currentVisitCount = shareLink.visitCount;

    if (!isOwner) {
      const updatedLink = await prisma.shareLink.update({
        where: { id: shareLink.id },
        data: { visitCount: { increment: 1 } },
        select: { visitCount: true },
      });
      currentVisitCount = updatedLink.visitCount;
    }

    // Auto-connect logged-in viewer to owner and track their visit count
    if (req.user && !isOwner) {
      await prisma.shareConnection.upsert({
        where: {
          shareLinkId_viewerId: {
            shareLinkId: shareLink.id,
            viewerId: req.user.id,
          },
        },
        update: {
          lastAccessedAt: new Date(),
          visitCount: { increment: 1 },
        },
        create: {
          shareLinkId: shareLink.id,
          ownerId: shareLink.ownerId,
          viewerId: req.user.id,
          visitCount: 1,
        },
      });
    }

    const rawApps =
      shareLink.scope === ShareScope.ALL
        ? await prisma.application.findMany({
            where: { userId: shareLink.ownerId },
            orderBy: { deadline: 'asc' },
          })
        : shareLink.applications;

    const now = new Date();
    const applications = rawApps.map((app) => {
      const enriched = enrichApplication(app, now);
      if (shareLink.permission === SharePermission.VIEW) {
        return { ...enriched, feedback: null };
      }
      return enriched;
    });

    res.status(200).json({
      success: true,
      data: {
        share: {
          id: shareLink.id,
          token: shareLink.token,
          title: shareLink.title,
          scope: shareLink.scope,
          permission: shareLink.permission,
          visitCount: currentVisitCount,
          createdAt: shareLink.createdAt,
        },
        owner: shareLink.owner,
        applications,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckApp(token: string, appId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { applications: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (appId) {
    const app = await prisma.application.findUnique({ where: { id: appId } });
    if (!app || app.userId !== shareLink.ownerId) {
      throw new AppError('Application not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.applications.some((a) => a.id === appId)
    ) {
      throw new AppError('Forbidden: this application is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckApp(token);
    const data = createApplicationSchema.parse(req.body);

    const created = await prisma.application.create({
      data: {
        userId: shareLink.ownerId,
        ...data,
        ...(shareLink.scope === ShareScope.SELECTED
          ? { shareLinks: { connect: { id: shareLink.id } } }
          : {}),
      },
    });

    res.status(201).json({
      success: true,
      message: 'Application created',
      data: { application: enrichApplication(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const appId = String(req.params.appId);
    await getEditableShareAndCheckApp(token, appId);
    const data = updateApplicationSchema.parse(req.body);

    const updated = await prisma.application.update({
      where: { id: appId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Application updated',
      data: { application: enrichApplication(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const appId = String(req.params.appId);
    await getEditableShareAndCheckApp(token, appId);

    await prisma.application.delete({ where: { id: appId } });

    res.status(200).json({
      success: true,
      message: 'Application deleted',
    });
  } catch (err) {
    next(err);
  }
}
