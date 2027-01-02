import type { User } from 'firebase/auth';

const endpoint =
  process.env.EXPO_PUBLIC_MLPC_API || 'https://mlpc-backend.onrender.com';
export const website =
  process.env.EXPO_PUBLIC_MLPC_SITE || 'https://mlpc-dashboard.vercel.app';
export type Person = {
  id: string;
  name: string;
  description: string;
  imdbUrl?: string;
  birthdayMonthDay?: string; // MM-DD, even if scheduled on another day.
  birthdayOn?: string; // Calendar day of the badge, never the birth date.
  imageUrl?: string | null;
};
export const sections = [
  { path: 'medialeaders', label: 'Media leaders' },
  { path: 'culturalinfluencers', label: 'Cultural influencers' },
] as const;

export async function request(
  user: User,
  path: string,
  method = 'GET',
  payload?: unknown,
) {
  const remove = method === 'DELETE';
  const token = await user.getIdToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(endpoint + path, {
      method,
      signal: controller.signal,
      credentials: 'omit',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/json',
        ...(method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
      },
      body: remove
        ? JSON.stringify({ confirm: 'DELETE' })
        : JSON.stringify(payload),
    });
    if (response.status === 401 || response.status === 403)
      throw Object.assign(new Error('Please sign out and sign in again.'), {
        code: 'access-denied',
      });
    if (!response.ok)
      throw new Error('The service is unavailable. Please try again.');
    if (remove) {
      if (response.status !== 204)
        throw new Error('Could not confirm deletion.');
      return;
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
export async function entries(
  user: User,
  section: string,
  date: string,
): Promise<Person[]> {
  const result = await request(
    user,
    '/' + section + '/today?date=' + encodeURIComponent(date),
  );
  if (!result?.success || !Array.isArray(result.data))
    throw new Error('Invalid calendar response');
  return result.data;
}
export const removeAccount = (user: User) =>
  request(user, '/auth/account', 'DELETE');
