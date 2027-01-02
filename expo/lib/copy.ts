import { requireOptionalNativeModule } from "expo";
import { Share } from "react-native";

// Absent from app builds made before copying was added: those open the share sheet, which has Copy in it.
const hasClipboard = Boolean(requireOptionalNativeModule("ExpoClipboard"));

/** Puts the words on the clipboard. "copied" when done, "shared" when the share sheet took them, "failed" otherwise. */
export async function copyText(text: string): Promise<"copied" | "shared" | "failed"> {
  try {
    if (hasClipboard) {
      const Clipboard = await import("expo-clipboard");
      await Clipboard.setStringAsync(text);
      return "copied";
    }
    await Share.share({ message: text });
    return "shared";
  } catch {
    return "failed";
  }
}
