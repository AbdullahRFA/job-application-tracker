import { NextFunction, Request, Response } from 'express';
import { RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from '../utils/appError';
import { getSystemSettings } from '../services/settingsService';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  isEmailVerified: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && typeof req.cookies.accessToken === 'string') {
    return req.cookies.accessToken;
  }
  return null;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired access token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        isEmailVerified: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new AppError('Account no longer exists', 401);
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next();
      return;
    }

    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        isEmailVerified: true,
        deletedAt: true,
      },
    });

    if (user && user.deletedAt === null && user.status === UserStatus.ACTIVE) {
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };
    }
  } catch {
    // Ignore invalid/expired token on optional auth routes
  }
  next();
}

export function requireVerifiedEmail(req: Request, _res: Response, next: NextFunction): void {
  const settings = getSystemSettings();
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }
  if (settings.requireEmailVerification && !req.user.isEmailVerified) {
    next(new AppError('Email verification required before accessing this resource', 403));
    return;
  }
  next();
}

export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('Forbidden: insufficient role permissions', 403));
      return;
    }
    next();
  };
}

export function requirePermission(permissionName: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      const roleRecord = await prisma.role.findUnique({
        where: { name: req.user.role },
        include: { permissions: { select: { name: true } } },
      });

      const hasPermission = roleRecord?.permissions.some((p) => p.name === permissionName) ?? false;
      if (!hasPermission) {
        throw new AppError(`Forbidden: missing permission ${permissionName}`, 403);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
