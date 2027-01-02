import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { MinisterFace } from "@/components/MinisterShelf";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** Opens a person's page; they are named by one of their ministry posts. */
export function openPerson(personId: string) {
  router.push({ pathname: "/minister/[id]", params: { id: personId } });
}

/**
 * Who posted something: their picture and name. With `personId` the whole row opens their
 * profile; a post made without a name has none, so the row is plain.
 */
export function PosterRow({
  label,
  name,
  photoUrl,
  personId,
  size = 52,
}: {
  label: string;
  name: string;
  photoUrl: string | null;
  personId?: string | null;
  size?: number;
}) {
  const colors = useThemeColors();
  const inside = (
    <>
      <MinisterFace url={photoUrl} size={size} />
      <View className="flex-1">
        <Text
          style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          style={{ fontFamily: fonts.bodyBold, fontSize: 19, lineHeight: 25, color: colors.foreground }}
        >
          {name}
        </Text>
      </View>
    </>
  );
  if (!personId) return <View className="flex-row items-center gap-item">{inside}</View>;
  return (
    <Pressable
      onPress={() => openPerson(personId)}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${name}. Open their profile`}
      className="min-h-[60px] flex-row items-center gap-item rounded-control active:opacity-70"
    >
      {inside}
      <SymbolView
        {...symbolProps("chevron.right")}
        size={18}
        tintColor={colors.mutedForeground}
        style={{ width: 18, height: 18 }}
      />
    </Pressable>
  );
}
