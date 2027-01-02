import { z } from "zod/v4";

/** One notice in the member's bell list. */
export const AppNotification = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  read: z.boolean(),
  /** The app page this notice opens: "needs", "church/<id>", "messages/<id>", "events/<id>", "free/<id>", "shots/<id>", "friends", or "" when it has no page in the app yet. */
  opens: z.string(),
});

export const NotificationList = z.object({
  notifications: z.array(AppNotification),
  unread: z.number(),
});

/** Which app page a website link leads to; only pages the app has. */
export function opensFor(link: string): string {
  if (/^\/needs(\?|$)/.test(link)) return "needs";
  if (link === "/profile?friends=1") return "friends";
  const chat = /^\/messages\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\?|$)/i.exec(link);
  if (chat) return `messages/${chat[1]!.toLowerCase()}`;
  const event = /^\/events\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\?|$)/i.exec(link);
  if (event) return `events/${event[1]!.toLowerCase()}`;
  const free = /^\/free-item\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\?|$)/i.exec(link);
  if (free) return `free/${free[1]!.toLowerCase()}`;
  const shot = /^\/shots\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\?|$)/i.exec(link);
  if (shot) return `shots/${shot[1]!.toLowerCase()}`;
  // A church's own page and its requests page both live on the church's page in the app.
  const church = /^\/church(?:-board)?\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\?|$)/i.exec(link);
  return church ? `church/${church[1]!.toLowerCase()}` : "";
}
