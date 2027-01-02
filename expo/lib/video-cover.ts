import { requireOptionalNativeModule } from "expo";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as ThumbnailModule from "expo-video-thumbnails";

import { shotLimits } from "@/lib/limits";

// Making a still from a video ships inside the app itself; a copy installed before it was added does not have it yet.
const Thumbnails: typeof ThumbnailModule | null = requireOptionalNativeModule("ExpoVideoThumbnails")
  ? require("expo-video-thumbnails")
  : null;
const Manipulator: typeof ManipulatorModule | null = requireOptionalNativeModule(
  "ExpoImageManipulator",
)
  ? require("expo-image-manipulator")
  : null;

export type VideoCover = { uri: string; base64: string };

const MAX_BASE64 = Math.ceil(shotLimits.coverBytes / 3) * 4;

/**
 * A still from one second into a chosen video, and its length when it can be read here.
 * The cover is null when this copy of the app cannot make one; the shot still posts without it.
 */
export async function videoCover(
  uri: string,
): Promise<{ cover: VideoCover | null; seconds: number | null }> {
  if (!Thumbnails || !Manipulator) return { cover: null, seconds: null };
  try {
    const still = await Thumbnails.getThumbnailAsync(uri, { time: 1000, quality: 0.8 });
    const out = await Manipulator.manipulateAsync(still.uri, [{ resize: { width: 360 } }], {
      compress: 0.6,
      format: Manipulator.SaveFormat.JPEG,
      base64: true,
    });
    const base64 = (out.base64 ?? "").replace(/^data:[^,]*,/, "");
    return {
      cover: base64 && base64.length <= MAX_BASE64 ? { uri: out.uri, base64 } : null,
      seconds: null,
    };
  } catch {
    return { cover: null, seconds: null };
  }
}

/**
 * Up to three stills from across a chosen video, as base64 JPEG. They are looked at for nudity
 * and violence before the video is shown to anyone. Empty when this copy of the app cannot make them.
 */
export async function videoStills(uri: string, seconds?: number | null): Promise<string[]> {
  if (!Thumbnails || !Manipulator) return [];
  const length = seconds && seconds > 0 ? seconds * 1000 : null;
  const times = length ? [length * 0.1, length * 0.5, length * 0.9] : [1000, 5000, 15000];
  const stills: string[] = [];
  for (const time of times) {
    try {
      const still = await Thumbnails.getThumbnailAsync(uri, { time: Math.round(time), quality: 0.7 });
      const out = await Manipulator.manipulateAsync(still.uri, [{ resize: { width: 360 } }], {
        compress: 0.5,
        format: Manipulator.SaveFormat.JPEG,
        base64: true,
      });
      const base64 = (out.base64 ?? "").replace(/^data:[^,]*,/, "");
      if (base64 && base64.length <= 400_000) stills.push(base64);
    } catch {
      // A time past the end of a short video gives no still; the others still count.
    }
  }
  return stills;
}
