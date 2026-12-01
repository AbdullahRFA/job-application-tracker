import { env } from '../config/env';
import { AppError } from '../utils/appError';

function resolveSupabaseUrl(): string {
  if (env.SUPABASE_URL) {
    return env.SUPABASE_URL.replace(/\/$/, '');
  }
  const dbUrl = process.env.DATABASE_URL || '';
  const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
  if (match && match[1]) {
    return `https://${match[1]}.supabase.co`;
  }
  return '';
}

async function ensurePublicBucket(supabaseUrl: string, serviceKey: string, bucket: string): Promise<void> {
  const checkRes = await fetch(`${supabaseUrl}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });

  if (checkRes.ok) return;

  const createRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
    }),
  });

  if (!createRes.ok && createRes.status !== 409) {
    const errText = await createRes.text();
    throw new AppError(`Failed to initialize Supabase Storage bucket: ${errText}`, 500);
  }
}

export async function uploadAvatarToSupabase(
  userId: string,
  buffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<string> {
  const supabaseUrl = resolveSupabaseUrl();
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = env.SUPABASE_STORAGE_BUCKET;

  if (!supabaseUrl || !serviceKey) {
    throw new AppError(
      'Supabase Storage is not configured. Please set SUPABASE_SERVICE_ROLE_KEY (and SUPABASE_URL) in backend environment variables.',
      400
    );
  }

  await ensurePublicBucket(supabaseUrl, serviceKey, bucket);

  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${userId}/avatar.${ext}`;

  const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': mimeType,
      'x-upsert': 'true',
    },
    body: new Uint8Array(buffer),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new AppError(`Supabase Storage upload failed: ${errText}`, 500);
  }

  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}?v=${Date.now()}`;
}
