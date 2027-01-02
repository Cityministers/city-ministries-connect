import { requireOptionalNativeModule } from "expo";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as PickerModule from "expo-image-picker";
import { Platform } from "react-native";

import { eventLimits, freeLimits } from "@/lib/limits";

// Choosing a photo ships inside the app itself; a copy installed before it was added does not have it yet.
const web = Platform.OS === "web";
const Picker: typeof PickerModule | null =
  web || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;
const Manipulator: typeof ManipulatorModule | null =
  web || requireOptionalNativeModule("ExpoImageManipulator")
    ? require("expo-image-manipulator")
    : null;

export const canPickPhoto = Picker != null && Manipulator != null;

export type PickedPhoto = { uri: string; base64: string };

const MAX_BASE64 = Math.ceil(freeLimits.photoBytes / 3) * 4;

/**
 * Lets the member choose one photo from their library and shrinks it for sending.
 * Null when they cancel; throws when the photo cannot be read or stays too large.
 */
export async function pickPhoto(): Promise<PickedPhoto | null> {
  if (!Picker || !Manipulator) throw new Error("unavailable");
  const result = await Picker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? shrink(asset) : null;
}

/** Shrinks a chosen picture until it is light enough to send; throws "too-large" when it never is. */
async function shrink(asset: PickerModule.ImagePickerAsset): Promise<PickedPhoto> {
  if (!Manipulator) throw new Error("unavailable");
  // Each try is smaller than the last, until the picture is light enough to send.
  for (const [width, compress] of [
    [1200, 0.7],
    [1200, 0.4],
    [800, 0.4],
  ] as const) {
    const resize = asset.width > 0 && asset.width <= width ? [] : [{ resize: { width } }];
    const out = await Manipulator.manipulateAsync(asset.uri, resize, {
      compress,
      format: Manipulator.SaveFormat.JPEG,
      base64: true,
    });
    // Some platforms hand the picture back as a whole data address.
    const base64 = (out.base64 ?? "").replace(/^data:[^,]*,/, "");
    if (base64 && base64.length <= MAX_BASE64) return { uri: out.uri, base64 };
  }
  throw new Error("too-large");
}

export type PickedVideo = {
  uri: string;
  type: "video/mp4" | "video/quicktime";
  /** The video's length when the library reports it. */
  seconds: number | null;
};

/**
 * Lets the member choose one video from their library. Null when they cancel; throws "too-large"
 * or "unsupported" when it cannot be sent.
 */
export async function pickVideo(): Promise<PickedVideo | null> {
  if (!Picker) throw new Error("unavailable");
  const result = await Picker.launchImageLibraryAsync({ mediaTypes: ["videos"] });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? asVideo(asset) : null;
}

/** A chosen video as it is sent; throws "too-large" or "unsupported" when it cannot be. */
function asVideo(asset: PickerModule.ImagePickerAsset): PickedVideo {
  if ((asset.fileSize ?? 0) > eventLimits.videoBytes) throw new Error("too-large");
  const name = `${asset.fileName ?? ""} ${asset.uri}`.toLowerCase();
  const type =
    asset.mimeType === "video/quicktime" || (!asset.mimeType && name.includes(".mov"))
      ? "video/quicktime"
      : asset.mimeType === "video/mp4" || (!asset.mimeType && name.includes(".mp4"))
        ? "video/mp4"
        : null;
  if (!type) throw new Error("unsupported");
  return { uri: asset.uri, type, seconds: asset.duration ? Math.round(asset.duration / 1000) : null };
}

export type PickedMedia = { photo: PickedPhoto; video?: never } | { video: PickedVideo; photo?: never };

/**
 * Lets the member choose one photo or one video from their library, for a message. Null when
 * they cancel; throws "too-large" or "unsupported" when it cannot be sent.
 */
export async function pickMedia(): Promise<PickedMedia | null> {
  if (!Picker || !Manipulator) throw new Error("unavailable");
  const result = await Picker.launchImageLibraryAsync({ mediaTypes: ["images", "videos"], quality: 1 });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const video = asset.type === "video" || (asset.mimeType ?? "").startsWith("video/");
  return video ? { video: asVideo(asset) } : { photo: await shrink(asset) };
}

/** Sends a chosen file to the one-time storage address the server handed out for it. */
export async function sendFile(uploadUrl: string, video: PickedVideo): Promise<void> {
  const file = await (await fetch(video.uri)).blob();
  if (file.size > eventLimits.videoBytes) throw new Error("too-large");
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "content-type": video.type },
    body: file,
  });
  if (!sent.ok) throw new Error("upload-failed");
}
