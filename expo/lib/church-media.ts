import { churchMediaLimits } from "@/lib/limits";

/**
 * Whether a church's page has no room left for another photo or video: 8 in all, 2 of them
 * videos. Takes each item already there, saying only whether it is a video.
 */
export function churchMediaFull(items: readonly { video: boolean }[], what: "photo" | "video") {
  if (items.length >= churchMediaLimits.items) return true;
  return what === "video" && items.filter((m) => m.video).length >= churchMediaLimits.videos;
}
