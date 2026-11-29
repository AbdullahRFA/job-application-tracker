import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';

interface ActivityParams {
  userId: string;
  actionType: string;
  entity: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

interface AuditParams {
  adminId: string | null;
  action: string;
  targetId: string;
  details?: Record<string, unknown>;
}

const PRIVATE_KEYS = new Set(['feedback', 'password', 'passwordHash', 'token', 'refreshToken']);

function sanitizeMetadata(metadata?: Record<string, unknown>): Prisma.InputJsonValue | undefined {
  if (!metadata) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!PRIVATE_KEYS.has(key)) {
      cleaned[key] = value;
    }
  }
  return cleaned as Prisma.InputJsonValue;
}

export async function logActivity(params: ActivityParams): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        actionType: params.actionType,
        entity: params.entity,
        ipAddress: params.ipAddress ?? null,
        metadata: sanitizeMetadata(params.metadata),
      },
    });
  } catch (error) {
    console.error('Failed to record ActivityLog:', error);
  }
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: params.adminId,
        action: params.action,
        targetId: params.targetId,
        details: sanitizeMetadata(params.details),
      },
    });
  } catch (error) {
    console.error('Failed to record AuditLog:', error);
  }
}
