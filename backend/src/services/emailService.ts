import { env } from '../config/env';

export interface EmailDispatchResult {
  delivered: boolean;
  previewUrl?: string;
}

/**
 * Email service abstraction (SRS Section 1.2 & 6).
 * Direct email sending is out of scope for v1.0; in development this logs
 * the verification/reset URL so flows can be tested end-to-end.
 */
export async function sendVerificationEmail(email: string, token: string): Promise<EmailDispatchResult> {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
  console.info(`[EmailService] Verification email queued for ${email}: ${verifyUrl}`);
  return {
    delivered: false,
    previewUrl: env.NODE_ENV !== 'production' ? verifyUrl : undefined,
  };
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<EmailDispatchResult> {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
  console.info(`[EmailService] Password reset email queued for ${email}: ${resetUrl}`);
  return {
    delivered: false,
    previewUrl: env.NODE_ENV !== 'production' ? resetUrl : undefined,
  };
}
