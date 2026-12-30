import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { Pressable, Text } from "react-native";

import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A church's video: a tile that plays it full screen in the phone's own player. */
export function VideoTile({ url, label, width, height }: VideoTileProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => void WebBrowser.openBrowserAsync(url)}
      accessibilityRole="button"
      accessibilityLabel={`Play ${label}`}
      className="items-center justify-center gap-stack rounded-card bg-card active:opacity-80"
      style={{ width, height, borderWidth: 1, borderColor: colors.border }}
    >
      <SymbolView
        {...symbolProps("play.circle")}
        size={64}
        tintColor={colors.primary}
        style={{ width: 64, height: 64 }}
      />
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 17,
          lineHeight: 22,
          color: colors.foreground,
        }}
      >
        Play video
      </Text>
    </Pressable>
  );
}

export type VideoTileProps = { url: string; label: string; width: number; height: number };
