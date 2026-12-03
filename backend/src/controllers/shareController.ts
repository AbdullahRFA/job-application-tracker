import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { ShareCategory, SharePermission, ShareScope } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { enrichApplication } from './applicationController';
import { enrichGovtJob } from './govtJobController';
import { enrichUniversityJob } from './universityJobController';
import { enrichBankJob } from './bankJobController';
import { enrichNgoJob } from './ngoJobController';
import { enrichCorporateJob } from './corporateJobController';
import { enrichDefenseJob } from './defenseJobController';
import { enrichHealthcareJob } from './healthcareJobController';
import { enrichRmgJob } from './rmgJobController';
import { enrichAutonomousJob } from './autonomousJobController';
import { enrichMediaAviationJob } from './mediaAviationJobController';
import { enrichResearchApp } from './researchAppController';
import { createShareSchema, updateShareSchema } from '../validators/shareValidator';
import { createApplicationSchema, updateApplicationSchema } from '../validators/applicationValidator';
import { createGovtJobSchema, updateGovtJobSchema } from '../validators/govtJobValidator';
import {
  createUniversityJobSchema,
  updateUniversityJobSchema,
} from '../validators/universityJobValidator';
import {
  createBankJobSchema,
  updateBankJobSchema,
} from '../validators/bankJobValidator';
import {
  createNgoJobSchema,
  updateNgoJobSchema,
} from '../validators/ngoJobValidator';
import {
  createCorporateJobSchema,
  updateCorporateJobSchema,
} from '../validators/corporateJobValidator';
import {
  createDefenseJobSchema,
  updateDefenseJobSchema,
} from '../validators/defenseJobValidator';
import {
  createHealthcareJobSchema,
  updateHealthcareJobSchema,
} from '../validators/healthcareJobValidator';
import {
  createRmgJobSchema,
  updateRmgJobSchema,
} from '../validators/rmgJobValidator';
import {
  createAutonomousJobSchema,
  updateAutonomousJobSchema,
} from '../validators/autonomousJobValidator';
import {
  createMediaAviationJobSchema,
  updateMediaAviationJobSchema,
} from '../validators/mediaAviationJobValidator';
import {
  createResearchAppSchema,
  updateResearchAppSchema,
} from '../validators/researchAppValidator';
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
    let connectGovtJobs: { id: string }[] = [];
    let connectUniversityJobs: { id: string }[] = [];
    let connectBankJobs: { id: string }[] = [];
    let connectNgoJobs: { id: string }[] = [];
    let connectCorporateJobs: { id: string }[] = [];
    let connectDefenseJobs: { id: string }[] = [];
    let connectHealthcareJobs: { id: string }[] = [];
    let connectRmgJobs: { id: string }[] = [];
    let connectAutonomousJobs: { id: string }[] = [];
    let connectMediaAviationJobs: { id: string }[] = [];
    let connectResearchApps: { id: string }[] = [];

    if (data.category === ShareCategory.GOVT) {
      if (data.scope === ShareScope.SELECTED && data.govtJobIds) {
        const owned = await prisma.govtJobApplication.findMany({
          where: { id: { in: data.govtJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.govtJobIds.length) {
          throw new AppError('One or more selected govt job circulars do not exist or belong to you', 403);
        }
        connectGovtJobs = owned.map((g) => ({ id: g.id }));
      }
    } else if (data.category === ShareCategory.UNIVERSITY) {
      if (data.scope === ShareScope.SELECTED && data.universityJobIds) {
        const owned = await prisma.universityJobApplication.findMany({
          where: { id: { in: data.universityJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.universityJobIds.length) {
          throw new AppError('One or more selected university job circulars do not exist or belong to you', 403);
        }
        connectUniversityJobs = owned.map((u) => ({ id: u.id }));
      }
    } else if (data.category === ShareCategory.BANK) {
      if (data.scope === ShareScope.SELECTED && data.bankJobIds) {
        const owned = await prisma.bankJobApplication.findMany({
          where: { id: { in: data.bankJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.bankJobIds.length) {
          throw new AppError('One or more selected bank job circulars do not exist or belong to you', 403);
        }
        connectBankJobs = owned.map((b) => ({ id: b.id }));
      }
    } else if (data.category === ShareCategory.NGO) {
      if (data.scope === ShareScope.SELECTED && data.ngoJobIds) {
        const owned = await prisma.ngoJobApplication.findMany({
          where: { id: { in: data.ngoJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.ngoJobIds.length) {
          throw new AppError('One or more selected NGO/INGO job circulars do not exist or belong to you', 403);
        }
        connectNgoJobs = owned.map((n) => ({ id: n.id }));
      }
    } else if (data.category === ShareCategory.CORPORATE) {
      if (data.scope === ShareScope.SELECTED && data.corporateJobIds) {
        const owned = await prisma.corporateJobApplication.findMany({
          where: { id: { in: data.corporateJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.corporateJobIds.length) {
          throw new AppError('One or more selected corporate/MNC job circulars do not exist or belong to you', 403);
        }
        connectCorporateJobs = owned.map((c) => ({ id: c.id }));
      }
    } else if (data.category === ShareCategory.DEFENSE) {
      if (data.scope === ShareScope.SELECTED && data.defenseJobIds) {
        const owned = await prisma.defenseJobApplication.findMany({
          where: { id: { in: data.defenseJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.defenseJobIds.length) {
          throw new AppError('One or more selected defense/law enforcement circulars do not exist or belong to you', 403);
        }
        connectDefenseJobs = owned.map((d) => ({ id: d.id }));
      }
    } else if (data.category === ShareCategory.HEALTHCARE) {
      if (data.scope === ShareScope.SELECTED && data.healthcareJobIds) {
        const owned = await prisma.healthcareJobApplication.findMany({
          where: { id: { in: data.healthcareJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.healthcareJobIds.length) {
          throw new AppError('One or more selected healthcare/pharma circulars do not exist or belong to you', 403);
        }
        connectHealthcareJobs = owned.map((h) => ({ id: h.id }));
      }
    } else if (data.category === ShareCategory.RMG) {
      if (data.scope === ShareScope.SELECTED && data.rmgJobIds) {
        const owned = await prisma.rmgJobApplication.findMany({
          where: { id: { in: data.rmgJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.rmgJobIds.length) {
          throw new AppError('One or more selected RMG/Textile circulars do not exist or belong to you', 403);
        }
        connectRmgJobs = owned.map((r) => ({ id: r.id }));
      }
    } else if (data.category === ShareCategory.AUTONOMOUS) {
      if (data.scope === ShareScope.SELECTED && data.autonomousJobIds) {
        const owned = await prisma.autonomousJobApplication.findMany({
          where: { id: { in: data.autonomousJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.autonomousJobIds.length) {
          throw new AppError('One or more selected autonomous/utility circulars do not exist or belong to you', 403);
        }
        connectAutonomousJobs = owned.map((a) => ({ id: a.id }));
      }
    } else if (data.category === ShareCategory.MEDIA_AVIATION) {
      if (data.scope === ShareScope.SELECTED && data.mediaAviationJobIds) {
        const owned = await prisma.mediaAviationJobApplication.findMany({
          where: { id: { in: data.mediaAviationJobIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.mediaAviationJobIds.length) {
          throw new AppError('One or more selected media/aviation/hospitality circulars do not exist or belong to you', 403);
        }
        connectMediaAviationJobs = owned.map((m) => ({ id: m.id }));
      }
    } else if (data.category === ShareCategory.RESEARCH) {
      if (data.scope === ShareScope.SELECTED && data.researchAppIds) {
        const owned = await prisma.researchApplication.findMany({
          where: { id: { in: data.researchAppIds }, userId: ownerId },
          select: { id: true },
        });
        if (owned.length !== data.researchAppIds.length) {
          throw new AppError('One or more selected research/thesis/PhD entries do not exist or belong to you', 403);
        }
        connectResearchApps = owned.map((r) => ({ id: r.id }));
      }
    } else if (data.scope === ShareScope.SELECTED && data.applicationIds) {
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
        category: data.category,
        scope: data.scope,
        permission: data.permission,
        ...(connectApps.length > 0 ? { applications: { connect: connectApps } } : {}),
        ...(connectGovtJobs.length > 0 ? { govtJobs: { connect: connectGovtJobs } } : {}),
        ...(connectUniversityJobs.length > 0
          ? { universityJobs: { connect: connectUniversityJobs } }
          : {}),
        ...(connectBankJobs.length > 0 ? { bankJobs: { connect: connectBankJobs } } : {}),
        ...(connectNgoJobs.length > 0 ? { ngoJobs: { connect: connectNgoJobs } } : {}),
        ...(connectCorporateJobs.length > 0
          ? { corporateJobs: { connect: connectCorporateJobs } }
          : {}),
        ...(connectDefenseJobs.length > 0
          ? { defenseJobs: { connect: connectDefenseJobs } }
          : {}),
        ...(connectHealthcareJobs.length > 0
          ? { healthcareJobs: { connect: connectHealthcareJobs } }
          : {}),
        ...(connectRmgJobs.length > 0
          ? { rmgJobs: { connect: connectRmgJobs } }
          : {}),
        ...(connectAutonomousJobs.length > 0
          ? { autonomousJobs: { connect: connectAutonomousJobs } }
          : {}),
        ...(connectMediaAviationJobs.length > 0
          ? { mediaAviationJobs: { connect: connectMediaAviationJobs } }
          : {}),
        ...(connectResearchApps.length > 0
          ? { researchApps: { connect: connectResearchApps } }
          : {}),
      },
      include: {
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
            connections: true,
          },
        },
      },
    });

    await logActivity({
      userId: ownerId,
      actionType: 'SHARE_CREATE',
      entity: 'ShareLink',
      metadata: { shareId: created.id, category: created.category, scope: created.scope, permission: created.permission },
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
            connections: true,
          },
        },
        applications: { select: { id: true, companyName: true, jobRole: true } },
        govtJobs: { select: { id: true, postName: true, ministryOrDept: true } },
        universityJobs: { select: { id: true, postName: true, universityName: true } },
        bankJobs: { select: { id: true, postName: true, bankName: true } },
        ngoJobs: { select: { id: true, postName: true, organizationName: true } },
        corporateJobs: { select: { id: true, postName: true, companyName: true } },
        defenseJobs: { select: { id: true, postOrCourseName: true, forceName: true } },
        healthcareJobs: { select: { id: true, postName: true, organizationName: true } },
        rmgJobs: { select: { id: true, postName: true, companyName: true } },
        autonomousJobs: { select: { id: true, postName: true, organizationName: true } },
        mediaAviationJobs: { select: { id: true, postName: true, organizationName: true } },
        researchApps: { select: { id: true, projectTitle: true, institutionName: true } },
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
        ...(data.govtJobIds !== undefined
          ? { govtJobs: { set: data.govtJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.universityJobIds !== undefined
          ? { universityJobs: { set: data.universityJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.bankJobIds !== undefined
          ? { bankJobs: { set: data.bankJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.ngoJobIds !== undefined
          ? { ngoJobs: { set: data.ngoJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.corporateJobIds !== undefined
          ? { corporateJobs: { set: data.corporateJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.defenseJobIds !== undefined
          ? { defenseJobs: { set: data.defenseJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.healthcareJobIds !== undefined
          ? { healthcareJobs: { set: data.healthcareJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.rmgJobIds !== undefined
          ? { rmgJobs: { set: data.rmgJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.autonomousJobIds !== undefined
          ? { autonomousJobs: { set: data.autonomousJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.mediaAviationJobIds !== undefined
          ? { mediaAviationJobs: { set: data.mediaAviationJobIds.map((jobId) => ({ id: jobId })) } }
          : {}),
        ...(data.researchAppIds !== undefined
          ? { researchApps: { set: data.researchAppIds.map((jobId) => ({ id: jobId })) } }
          : {}),
      },
      include: {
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
            connections: true,
          },
        },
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
            category: true,
            scope: true,
            permission: true,
            createdAt: true,
            _count: { select: { applications: true, govtJobs: true, universityJobs: true, bankJobs: true, ngoJobs: true, corporateJobs: true, defenseJobs: true, healthcareJobs: true, rmgJobs: true, autonomousJobs: true, mediaAviationJobs: true, researchApps: true } },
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
            category: true,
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
        govtJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        universityJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        bankJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        ngoJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        corporateJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        defenseJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        healthcareJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        rmgJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        autonomousJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        mediaAviationJobs: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
        researchApps: { orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }] },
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

    const now = new Date();
    let applications: ReturnType<typeof enrichApplication>[] = [];
    let govtJobs: ReturnType<typeof enrichGovtJob>[] = [];
    let universityJobs: ReturnType<typeof enrichUniversityJob>[] = [];
    let bankJobs: ReturnType<typeof enrichBankJob>[] = [];
    let ngoJobs: ReturnType<typeof enrichNgoJob>[] = [];
    let corporateJobs: ReturnType<typeof enrichCorporateJob>[] = [];
    let defenseJobs: ReturnType<typeof enrichDefenseJob>[] = [];
    let healthcareJobs: ReturnType<typeof enrichHealthcareJob>[] = [];
    let rmgJobs: ReturnType<typeof enrichRmgJob>[] = [];
    let autonomousJobs: ReturnType<typeof enrichAutonomousJob>[] = [];
    let mediaAviationJobs: ReturnType<typeof enrichMediaAviationJob>[] = [];
    let researchApps: ReturnType<typeof enrichResearchApp>[] = [];

    if (shareLink.category === ShareCategory.GOVT) {
      const rawGovtJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.govtJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.govtJobs;

      govtJobs = rawGovtJobs.map((job) => {
        const enriched = enrichGovtJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.UNIVERSITY) {
      const rawUniversityJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.universityJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.universityJobs;

      universityJobs = rawUniversityJobs.map((job) => {
        const enriched = enrichUniversityJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.BANK) {
      const rawBankJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.bankJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.bankJobs;

      bankJobs = rawBankJobs.map((job) => {
        const enriched = enrichBankJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.NGO) {
      const rawNgoJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.ngoJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.ngoJobs;

      ngoJobs = rawNgoJobs.map((job) => {
        const enriched = enrichNgoJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.CORPORATE) {
      const rawCorporateJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.corporateJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.corporateJobs;

      corporateJobs = rawCorporateJobs.map((job) => {
        const enriched = enrichCorporateJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.DEFENSE) {
      const rawDefenseJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.defenseJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.defenseJobs;

      defenseJobs = rawDefenseJobs.map((job) => {
        const enriched = enrichDefenseJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.HEALTHCARE) {
      const rawHealthcareJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.healthcareJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.healthcareJobs;

      healthcareJobs = rawHealthcareJobs.map((job) => {
        const enriched = enrichHealthcareJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.RMG) {
      const rawRmgJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.rmgJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.rmgJobs;

      rmgJobs = rawRmgJobs.map((job) => {
        const enriched = enrichRmgJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.AUTONOMOUS) {
      const rawAutonomousJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.autonomousJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.autonomousJobs;

      autonomousJobs = rawAutonomousJobs.map((job) => {
        const enriched = enrichAutonomousJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.MEDIA_AVIATION) {
      const rawMediaAviationJobs =
        shareLink.scope === ShareScope.ALL
          ? await prisma.mediaAviationJobApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.mediaAviationJobs;

      mediaAviationJobs = rawMediaAviationJobs.map((job) => {
        const enriched = enrichMediaAviationJob(job, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else if (shareLink.category === ShareCategory.RESEARCH) {
      const rawResearchApps =
        shareLink.scope === ShareScope.ALL
          ? await prisma.researchApplication.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: [{ closingDate: 'asc' }, { createdAt: 'desc' }],
            })
          : shareLink.researchApps;

      researchApps = rawResearchApps.map((app) => {
        const enriched = enrichResearchApp(app, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, notes: null };
        }
        return enriched;
      });
    } else {
      const rawApps =
        shareLink.scope === ShareScope.ALL
          ? await prisma.application.findMany({
              where: { userId: shareLink.ownerId },
              orderBy: { deadline: 'asc' },
            })
          : shareLink.applications;

      applications = rawApps.map((app) => {
        const enriched = enrichApplication(app, now);
        if (shareLink.permission === SharePermission.VIEW) {
          return { ...enriched, feedback: null };
        }
        return enriched;
      });
    }

    res.status(200).json({
      success: true,
      data: {
        share: {
          id: shareLink.id,
          token: shareLink.token,
          title: shareLink.title,
          category: shareLink.category,
          scope: shareLink.scope,
          permission: shareLink.permission,
          visitCount: currentVisitCount,
          createdAt: shareLink.createdAt,
        },
        owner: shareLink.owner,
        applications,
        govtJobs,
        universityJobs,
        bankJobs,
        ngoJobs,
        corporateJobs,
        defenseJobs,
        healthcareJobs,
        rmgJobs,
        autonomousJobs,
        mediaAviationJobs,
        researchApps,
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

async function getEditableShareAndCheckGovtJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { govtJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.GOVT) {
    throw new AppError('This share link is not for government job circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.govtJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Govt job circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.govtJobs.some((g) => g.id === jobId)
    ) {
      throw new AppError('Forbidden: this govt job circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckGovtJob(token);
    const data = createGovtJobSchema.parse(req.body);

    const created = await prisma.govtJobApplication.create({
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
      message: 'Govt job circular created',
      data: { govtJob: enrichGovtJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckGovtJob(token, jobId);
    const data = updateGovtJobSchema.parse(req.body);

    const updated = await prisma.govtJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Govt job circular updated',
      data: { govtJob: enrichGovtJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckGovtJob(token, jobId);

    await prisma.govtJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Govt job circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckUniversityJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { universityJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.UNIVERSITY) {
    throw new AppError('This share link is not for university job circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.universityJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('University job circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.universityJobs.some((u) => u.id === jobId)
    ) {
      throw new AppError('Forbidden: this university job circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckUniversityJob(token);
    const data = createUniversityJobSchema.parse(req.body);

    const created = await prisma.universityJobApplication.create({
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
      message: 'University job circular created',
      data: { universityJob: enrichUniversityJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckUniversityJob(token, jobId);
    const data = updateUniversityJobSchema.parse(req.body);

    const updated = await prisma.universityJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'University job circular updated',
      data: { universityJob: enrichUniversityJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckUniversityJob(token, jobId);

    await prisma.universityJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'University job circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckBankJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { bankJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.BANK) {
    throw new AppError('This share link is not for bank job circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.bankJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Bank job circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.bankJobs.some((b) => b.id === jobId)
    ) {
      throw new AppError('Forbidden: this bank job circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckBankJob(token);
    const data = createBankJobSchema.parse(req.body);

    const created = await prisma.bankJobApplication.create({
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
      message: 'Bank job circular created',
      data: { bankJob: enrichBankJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckBankJob(token, jobId);
    const data = updateBankJobSchema.parse(req.body);

    const updated = await prisma.bankJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Bank job circular updated',
      data: { bankJob: enrichBankJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckBankJob(token, jobId);

    await prisma.bankJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Bank job circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckNgoJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { ngoJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.NGO) {
    throw new AppError('This share link is not for NGO/INGO job circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.ngoJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('NGO/INGO job circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.ngoJobs.some((n) => n.id === jobId)
    ) {
      throw new AppError('Forbidden: this NGO/INGO job circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckNgoJob(token);
    const data = createNgoJobSchema.parse(req.body);

    const created = await prisma.ngoJobApplication.create({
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
      message: 'NGO/INGO job circular created',
      data: { ngoJob: enrichNgoJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckNgoJob(token, jobId);
    const data = updateNgoJobSchema.parse(req.body);

    const updated = await prisma.ngoJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'NGO/INGO job circular updated',
      data: { ngoJob: enrichNgoJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckNgoJob(token, jobId);

    await prisma.ngoJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'NGO/INGO job circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckCorporateJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { corporateJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.CORPORATE) {
    throw new AppError('This share link is not for corporate/MNC job circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.corporateJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Corporate/MNC job circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.corporateJobs.some((c) => c.id === jobId)
    ) {
      throw new AppError('Forbidden: this corporate/MNC job circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckCorporateJob(token);
    const data = createCorporateJobSchema.parse(req.body);

    const created = await prisma.corporateJobApplication.create({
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
      message: 'Corporate/MNC job circular created',
      data: { corporateJob: enrichCorporateJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckCorporateJob(token, jobId);
    const data = updateCorporateJobSchema.parse(req.body);

    const updated = await prisma.corporateJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Corporate/MNC job circular updated',
      data: { corporateJob: enrichCorporateJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckCorporateJob(token, jobId);

    await prisma.corporateJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Corporate/MNC job circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckDefenseJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { defenseJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.DEFENSE) {
    throw new AppError('This share link is not for defense/law enforcement circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.defenseJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Defense/Law Enforcement circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.defenseJobs.some((d) => d.id === jobId)
    ) {
      throw new AppError('Forbidden: this defense/law enforcement circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckDefenseJob(token);
    const data = createDefenseJobSchema.parse(req.body);

    const created = await prisma.defenseJobApplication.create({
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
      message: 'Defense / Law Enforcement circular created',
      data: { defenseJob: enrichDefenseJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckDefenseJob(token, jobId);
    const data = updateDefenseJobSchema.parse(req.body);

    const updated = await prisma.defenseJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Defense / Law Enforcement circular updated',
      data: { defenseJob: enrichDefenseJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckDefenseJob(token, jobId);

    await prisma.defenseJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Defense / Law Enforcement circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckHealthcareJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { healthcareJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.HEALTHCARE) {
    throw new AppError('This share link is not for healthcare/pharma circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.healthcareJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Healthcare/Pharma circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.healthcareJobs.some((h) => h.id === jobId)
    ) {
      throw new AppError('Forbidden: this healthcare/pharma circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

async function getEditableShareAndCheckMediaAviationJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { mediaAviationJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.MEDIA_AVIATION) {
    throw new AppError('This share link is not for media/aviation/hospitality circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.mediaAviationJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Media/Aviation/Hospitality circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.mediaAviationJobs.some((m) => m.id === jobId)
    ) {
      throw new AppError('Forbidden: this media/aviation/hospitality circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

async function getEditableShareAndCheckAutonomousJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { autonomousJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.AUTONOMOUS) {
    throw new AppError('This share link is not for autonomous/utility circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.autonomousJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('Autonomous/Utility circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.autonomousJobs.some((a) => a.id === jobId)
    ) {
      throw new AppError('Forbidden: this autonomous/utility circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckHealthcareJob(token);
    const data = createHealthcareJobSchema.parse(req.body);

    const created = await prisma.healthcareJobApplication.create({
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
      message: 'Healthcare / Pharma circular created',
      data: { healthcareJob: enrichHealthcareJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createSharedMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckMediaAviationJob(token);
    const data = createMediaAviationJobSchema.parse(req.body);

    const created = await prisma.mediaAviationJobApplication.create({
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
      message: 'Media / Aviation / Hospitality circular created',
      data: { mediaAviationJob: enrichMediaAviationJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createSharedAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckAutonomousJob(token);
    const data = createAutonomousJobSchema.parse(req.body);

    const created = await prisma.autonomousJobApplication.create({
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
      message: 'Autonomous / Utility circular created',
      data: { autonomousJob: enrichAutonomousJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckHealthcareJob(token, jobId);
    const data = updateHealthcareJobSchema.parse(req.body);

    const updated = await prisma.healthcareJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Healthcare / Pharma circular updated',
      data: { healthcareJob: enrichHealthcareJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckMediaAviationJob(token, jobId);
    const data = updateMediaAviationJobSchema.parse(req.body);

    const updated = await prisma.mediaAviationJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Media / Aviation / Hospitality circular updated',
      data: { mediaAviationJob: enrichMediaAviationJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckAutonomousJob(token, jobId);
    const data = updateAutonomousJobSchema.parse(req.body);

    const updated = await prisma.autonomousJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Autonomous / Utility circular updated',
      data: { autonomousJob: enrichAutonomousJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckHealthcareJob(token, jobId);

    await prisma.healthcareJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Healthcare / Pharma circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckRmgJob(token: string, jobId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { rmgJobs: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.RMG) {
    throw new AppError('This share link is not for RMG/Textile circulars', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (jobId) {
    const job = await prisma.rmgJobApplication.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== shareLink.ownerId) {
      throw new AppError('RMG/Textile circular not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.rmgJobs.some((r) => r.id === jobId)
    ) {
      throw new AppError('Forbidden: this RMG/Textile circular is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckRmgJob(token);
    const data = createRmgJobSchema.parse(req.body);

    const created = await prisma.rmgJobApplication.create({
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
      message: 'RMG / Textile circular created',
      data: { rmgJob: enrichRmgJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckRmgJob(token, jobId);
    const data = updateRmgJobSchema.parse(req.body);

    const updated = await prisma.rmgJobApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'RMG / Textile circular updated',
      data: { rmgJob: enrichRmgJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckRmgJob(token, jobId);

    await prisma.rmgJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'RMG / Textile circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckAutonomousJob(token, jobId);

    await prisma.autonomousJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Autonomous / Utility circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckMediaAviationJob(token, jobId);

    await prisma.mediaAviationJobApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Media / Aviation / Hospitality circular deleted',
    });
  } catch (err) {
    next(err);
  }
}

async function getEditableShareAndCheckResearchApp(token: string, appId?: string) {
  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { researchApps: { select: { id: true } } },
  });

  if (!shareLink || !shareLink.isActive) {
    throw new AppError('This share link is invalid or has been revoked', 404);
  }
  if (shareLink.category !== ShareCategory.RESEARCH) {
    throw new AppError('This share link is not for research/thesis/PhD entries', 400);
  }
  if (shareLink.permission !== SharePermission.EDIT) {
    throw new AppError('Forbidden: this share link is View-Only', 403);
  }

  if (appId) {
    const app = await prisma.researchApplication.findUnique({ where: { id: appId } });
    if (!app || app.userId !== shareLink.ownerId) {
      throw new AppError('Research/Thesis/PhD entry not found in this shared list', 404);
    }
    if (
      shareLink.scope === ShareScope.SELECTED &&
      !shareLink.researchApps.some((r) => r.id === appId)
    ) {
      throw new AppError('Forbidden: this research/thesis/PhD entry is not part of this share link', 403);
    }
  }

  return shareLink;
}

export async function createSharedResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const shareLink = await getEditableShareAndCheckResearchApp(token);
    const data = createResearchAppSchema.parse(req.body);

    const created = await prisma.researchApplication.create({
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
      message: 'Research / Thesis / PhD entry created',
      data: { researchApp: enrichResearchApp(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSharedResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckResearchApp(token, jobId);
    const data = updateResearchAppSchema.parse(req.body);

    const updated = await prisma.researchApplication.update({
      where: { id: jobId },
      data,
    });

    res.status(200).json({
      success: true,
      message: 'Research / Thesis / PhD entry updated',
      data: { researchApp: enrichResearchApp(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSharedResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = String(req.params.token);
    const jobId = String(req.params.jobId);
    await getEditableShareAndCheckResearchApp(token, jobId);

    await prisma.researchApplication.delete({ where: { id: jobId } });

    res.status(200).json({
      success: true,
      message: 'Research / Thesis / PhD entry deleted',
    });
  } catch (err) {
    next(err);
  }
}
