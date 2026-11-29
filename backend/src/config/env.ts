import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

function getSecret(name: string, fallback: string): string {
  const value = process.env[name];
  if (value && value.trim().length > 0) {
    return value;
  }
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 4000,
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  JWT_ACCESS_SECRET: getSecret('JWT_ACCESS_SECRET', 'dev_access_secret_change_in_production_2026'),
  JWT_REFRESH_SECRET: getSecret('JWT_REFRESH_SECRET', 'dev_refresh_secret_change_in_production_2026'),
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  MAX_FAILED_LOGIN_ATTEMPTS: Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS) || 5,
  LOCKOUT_DURATION_MINUTES: Number(process.env.LOCKOUT_DURATION_MINUTES) || 15,
  SESSION_IDLE_TIMEOUT_MINUTES: Number(process.env.SESSION_IDLE_TIMEOUT_MINUTES) || 30,
  BCRYPT_ROUNDS: Number(process.env.BCRYPT_ROUNDS) || 12,
};
