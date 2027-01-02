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
