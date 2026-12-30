import { ShieldAlert } from "lucide-react-native";
import { Text, View } from "react-native";

import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";
import { wayTone } from "@/lib/ways";

/** The owner's safety note for a ministry type. Always shown in full where it applies. */
export function CautionNote({ paragraphs }: { paragraphs: string[] }) {
  const colors = useThemeColors();
  if (paragraphs.length === 0) return null;
  return (
    <View
      accessibilityRole="alert"
      className="gap-inline rounded-control p-inset"
      style={{ borderWidth: 1, borderColor: wayTone("amber"), backgroundColor: colors.card }}
    >
      <View className="flex-row items-center gap-inline">
        <ShieldAlert size={22} color={wayTone("amber")} strokeWidth={2} />
        <Text
          className="flex-1"
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 18,
            lineHeight: 24,
            color: colors.foreground,
          }}
        >
          Please use caution
        </Text>
      </View>
      {paragraphs.map((paragraph) => (
        <Text
          key={paragraph.slice(0, 32)}
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.foreground }}
        >
          {paragraph}
        </Text>
      ))}
    </View>
  );
}
