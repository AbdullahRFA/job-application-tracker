import jwt, { SignOptions } from 'jsonwebtoken';
import { RoleName } from '@prisma/client';
import { env } from '../config/env';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: RoleName;
  name: string;
  isEmailVerified: boolean;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenType: 'refresh';
}

export type TokenPurpose = 'email-verify' | 'password-reset';

export interface PurposeTokenPayload {
  sub: string;
  email: string;
  purpose: TokenPurpose;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function signRefreshToken(userId: string): string {
  const payload: RefreshTokenPayload = { sub: userId, tokenType: 'refresh' };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  if (decoded.tokenType !== 'refresh') {
    throw new Error('Invalid refresh token type');
  }
  return decoded;
}

export function signPurposeToken(
  userId: string,
  email: string,
  purpose: TokenPurpose,
  expiresIn: SignOptions['expiresIn'] = '24h'
): string {
  const payload: PurposeTokenPayload = { sub: userId, email, purpose };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn });
}

export function verifyPurposeToken(token: string, expectedPurpose: TokenPurpose): PurposeTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as PurposeTokenPayload;
  if (decoded.purpose !== expectedPurpose) {
    throw new Error(`Invalid token purpose: expected ${expectedPurpose}`);
  }
  return decoded;
}
