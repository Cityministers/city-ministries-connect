import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { KindBadge } from "@/components/KindBadge";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

import type { Pin } from "./CityMap.shared";

function open(pin: Pin) {
  if (pin.kind === "churches") router.push({ pathname: "/church/[id]", params: { id: pin.id } });
  else router.push({ pathname: "/post/[kind]/[id]", params: { kind: pin.kind, id: pin.id } });
}

/**
 * The pin someone tapped on a map: its icon, its title and Open. Who posted it and the ways to
 * reach them are on the page that opens, never here.
 */
export function PinCard({ pin }: { pin: Pin }) {
  const colors = useThemeColors();
  return (
    <View className="gap-item rounded-control bg-card px-item py-item">
      <Pressable
        onPress={() => open(pin)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${pin.title}`}
        className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
      >
        <KindBadge kind={pin.kind} iconId={pin.iconId} size={40} />
        <Text
          numberOfLines={2}
          className="flex-1"
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          {pin.title}
        </Text>
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 15,
            lineHeight: 20,
            color: colors.primary,
          }}
        >
          Open
        </Text>
      </Pressable>
    </View>
  );
}
