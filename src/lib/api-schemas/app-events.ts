import { z } from "zod/v4";

export function eventHostAllowed(
  church: { owner_id: string; status: string; events_approved: boolean } | null,
  userId: string,
) {
  return Boolean(
    church && church.owner_id === userId && church.status === "active" && church.events_approved,
  );
}
export function localEventTime(local: string, zone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(local)) return null;
  try {
    const target = Date.parse(local.replace(" ", "T") + ":00Z");
    if (!Number.isFinite(target)) return null;
    const format = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    let guess = target;
    for (let i = 0; i < 3; i++) {
      const shown = format.format(new Date(guess));
      guess += target - Date.parse(shown.replace(" ", "T") + ":00Z");
    }
    if (format.format(new Date(guess)) !== local) return null;
    return new Date(guess).toISOString();
  } catch {
    return null;
  }
}
export const EventInput = z.object({
  churchId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  localTime: z.string(),
  timeZone: z.string().max(80),
  venue: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  zip: z.string().trim().min(1).max(20),
});
export const CommunityEvent = z.object({
  id: z.uuid(),
  churchId: z.uuid(),
  host: z.string(),
  title: z.string(),
  description: z.string(),
  startsAt: z.string(),
  timeZone: z.string(),
  venue: z.string(),
  city: z.string(),
  zip: z.string(),
  canceled: z.boolean(),
  mine: z.boolean(),
  canEdit: z.boolean(),
});
