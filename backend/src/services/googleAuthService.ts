import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { AppError } from '../utils/appError';
import { env } from '../config/env';

const googleClient = new OAuth2Client();

export interface GoogleProfile {
  email: string;
  name: string;
  picture?: string;
}

export function normalizeVerifiedGoogleProfile(payload: TokenPayload | undefined): GoogleProfile {
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError('A verified Google email address is required', 401);
  }

  const email = payload.email.trim().toLowerCase();
  return {
    email,
    name: payload.name?.trim() || email.split('@')[0],
    ...(payload.picture ? { picture: payload.picture } : {}),
  };
}

export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError('Google sign-in is not configured', 503);
  }

  let payload: TokenPayload | undefined;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Invalid or expired Google credential', 401);
  }

  return normalizeVerifiedGoogleProfile(payload);
}
