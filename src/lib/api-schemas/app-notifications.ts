import { z } from "zod/v4";

/** One notice in the member's bell list. */
export const AppNotification = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  read: z.boolean(),
  /** The app page this notice opens: "needs", or "" when it has no page in the app yet. */
  opens: z.string(),
});

export const NotificationList = z.object({
  notifications: z.array(AppNotification),
  unread: z.number(),
});

/** Which app page a website link leads to; only pages the app has. */
export function opensFor(link: string): string {
  return /^\/needs(\?|$)/.test(link) ? "needs" : "";
}
