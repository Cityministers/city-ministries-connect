import { requireOptionalNativeModule } from "expo";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as PickerModule from "expo-image-picker";
import { Platform } from "react-native";

import { freeLimits } from "@/lib/limits";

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
  if (!asset) return null;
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
