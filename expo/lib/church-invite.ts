/** The words a member hands to their church's leaders. The app only opens Mail or Messages; it sends nothing. */

export const INVITE_URL = "https://cityministers.com";

export const INVITE_SUBJECT = "Could our church join City Ministers?";

/** The invitation, ready to paste or send as it is. */
export function leaderInvite(): string {
  return `Hello! I'm using City Ministers, where neighbors serve each other with their gifts, share needs and pray together. I'd love for our church to be on it, so our members can connect to it as their home church and see its boards. Registering takes a few minutes: ${INVITE_URL}`;
}

/** Opens a new email with the subject and words already typed; the member picks who gets it. */
export function emailLink(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
