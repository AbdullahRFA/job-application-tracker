import { env } from '../config/env';

export interface SystemSettings {
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  sessionIdleTimeoutMinutes: number;
  requireEmailVerification: boolean;
}

const currentSettings: SystemSettings = {
  maxFailedLoginAttempts: env.MAX_FAILED_LOGIN_ATTEMPTS,
  lockoutDurationMinutes: env.LOCKOUT_DURATION_MINUTES,
  sessionIdleTimeoutMinutes: env.SESSION_IDLE_TIMEOUT_MINUTES,
  requireEmailVerification: true,
};

export function getSystemSettings(): SystemSettings {
  return { ...currentSettings };
}

export function updateSystemSettings(partial: Partial<SystemSettings>): SystemSettings {
  if (typeof partial.maxFailedLoginAttempts === 'number' && partial.maxFailedLoginAttempts >= 1) {
    currentSettings.maxFailedLoginAttempts = partial.maxFailedLoginAttempts;
  }
  if (typeof partial.lockoutDurationMinutes === 'number' && partial.lockoutDurationMinutes >= 1) {
    currentSettings.lockoutDurationMinutes = partial.lockoutDurationMinutes;
  }
  if (typeof partial.sessionIdleTimeoutMinutes === 'number' && partial.sessionIdleTimeoutMinutes >= 1) {
    currentSettings.sessionIdleTimeoutMinutes = partial.sessionIdleTimeoutMinutes;
  }
  if (typeof partial.requireEmailVerification === 'boolean') {
    currentSettings.requireEmailVerification = partial.requireEmailVerification;
  }
  return getSystemSettings();
}
