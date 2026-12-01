import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface EmailDispatchResult {
  delivered: boolean;
  previewUrl?: string;
}

export interface ReminderApplicationItem {
  companyName: string;
  jobRole: string;
  deadline: Date;
  action: string | null;
}

function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function createTransporter() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

async function sendMail(to: string, subject: string, text: string, html: string): Promise<boolean> {
  if (!isSmtpConfigured()) {
    return false;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    text,
    html,
  });
  return true;
}

export async function sendVerificationEmail(email: string, token: string): Promise<EmailDispatchResult> {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
  const delivered = await sendMail(
    email,
    'Verify your JobTrack email address',
    `Please verify your email by visiting: ${verifyUrl}`,
    `<p>Welcome to <strong>JobTrack</strong>!</p><p>Please verify your email address by clicking <a href="${verifyUrl}">here</a>.</p>`
  );

  if (!delivered) {
    console.info(`[EmailService] Verification email queued for ${email}: ${verifyUrl}`);
  }
  return {
    delivered,
    previewUrl: !delivered && env.NODE_ENV !== 'production' ? verifyUrl : undefined,
  };
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<EmailDispatchResult> {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
  const delivered = await sendMail(
    email,
    'Reset your JobTrack password',
    `Reset your password by visiting: ${resetUrl}`,
    `<p>You requested a password reset for <strong>JobTrack</strong>.</p><p>Click <a href="${resetUrl}">here</a> to set a new password.</p>`
  );

  if (!delivered) {
    console.info(`[EmailService] Password reset email queued for ${email}: ${resetUrl}`);
  }
  return {
    delivered,
    previewUrl: !delivered && env.NODE_ENV !== 'production' ? resetUrl : undefined,
  };
}

export function formatLeadTime(minutes: number): string {
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

export async function sendDeadlineReminderEmail(
  email: string,
  userName: string,
  apps: ReminderApplicationItem[],
  leadMinutes = 2880
): Promise<EmailDispatchResult> {
  const appUrl = `${env.FRONTEND_URL}/applications`;
  const windowLabel = formatLeadTime(leadMinutes);
  const lines = apps.map(
    (a) =>
      `- ${a.companyName} (${a.jobRole}) — Due ${a.deadline.toUTCString()}${
        a.action ? ` | Next: ${a.action}` : ''
      }`
  );

  const text = [
    `Hi ${userName},`,
    '',
    `You have ${apps.length} job application deadline(s) approaching within the next ${windowLabel}:`,
    ...lines,
    '',
    `Review your applications: ${appUrl}`,
  ].join('\n');

  const htmlItems = apps
    .map(
      (a) =>
        `<li><strong>${a.companyName}</strong> — ${a.jobRole} (Due: ${a.deadline.toUTCString()})${
          a.action ? ` • Next: ${a.action}` : ''
        }</li>`
    )
    .join('');

  const html = `
    <p>Hi ${userName},</p>
    <p>You have <strong>${apps.length}</strong> job application deadline(s) approaching within the next <strong>${windowLabel}</strong>:</p>
    <ul>${htmlItems}</ul>
    <p><a href="${appUrl}">Open JobTrack Applications</a></p>
  `;

  const delivered = await sendMail(
    email,
    `JobTrack Reminder: ${apps.length} upcoming deadline(s) within ${windowLabel}`,
    text,
    html
  );

  if (!delivered) {
    console.info(`[EmailService] Deadline reminder (SMTP not configured) for ${email}:\n${text}`);
  }

  return { delivered };
}
