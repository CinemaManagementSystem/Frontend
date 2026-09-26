export const DEFAULT_AVATAR_URL = '/default-avatar.png';

export function normalizeAvatar(avatar?: string | null): string | undefined {
  const value = avatar?.trim();
  if (
    !value ||
    value === DEFAULT_AVATAR_URL ||
    value.includes('photo-1535713875002-d1d0cf377fde') ||
    value.includes('unsplash.com')
  ) {
    return undefined;
  }
  return value;
}

export function getAvatarSrc(avatar?: string | null): string {
  return normalizeAvatar(avatar) ?? DEFAULT_AVATAR_URL;
}
