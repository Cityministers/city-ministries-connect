/** Storage paths include account identifiers; expose only the volunteer entry id. */
export function volunteerAvatarUrl(signupId: string, avatar: string | null): string | null {
  if (!avatar) return null;
  if (/^https?:\/\//i.test(avatar) && !avatar.includes('/storage/v1/')) return avatar;
  return `/api/volunteer-avatar/${encodeURIComponent(signupId)}`;
}