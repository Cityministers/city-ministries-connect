import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { Note } from "@/components/Form";
import { useHomeChurch } from "@/lib/home-church";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export type Audience = "public" | "church" | "profile";

const ALL: readonly Audience[] = ["public", "church", "profile"];

/** Asked on every new post: everyone, the member's church only, or only their own profile. */
export function AudienceChoice({
  value,
  onChange,
  error,
  options = ALL,
  churchName,
}: {
  value: Audience | null;
  onChange: (audience: Audience) => void;
  error?: string;
  options?: readonly Audience[];
  /** The church the post belongs to already, such as an event's host; otherwise the Home Church. */
  churchName?: string;
}) {
  const colors = useThemeColors();
  const home = useHomeChurch();
  const church = churchName ?? home.church?.name;
  const rows: Record<Audience, { title: string; line: string; icon: string }> = {
    public: { title: "Public", line: "Everyone nearby can see it.", icon: "globe" },
    church: {
      title: "My church only",
      line: church
        ? `Only people at ${church} can see it.`
        : "Choose your Home Church first, then come back.",
      icon: "building.columns",
    },
    profile: {
      title: "Only on my profile",
      line: "Shown on your profile page, not on the boards or the map.",
      icon: "person.crop.circle",
    },
  };
  return (
    <View className="gap-stack" accessibilityRole="radiogroup" accessibilityLabel="Who can see this?">
      <Text
        style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}
      >
        Who can see this?
      </Text>
      {options.map((option) => {
        const row = rows[option];
        const on = value === option;
        const needsChurch = option === "church" && !church;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={row.title}
            accessibilityState={{ selected: on }}
            onPress={() => (needsChurch ? router.push("/home-church") : onChange(option))}
            className="min-h-[64px] flex-row items-center gap-item rounded-control bg-card px-inset py-stack active:opacity-80"
            style={{ borderWidth: 2, borderColor: on ? colors.primary : colors.border }}
          >
            <SymbolView
              {...symbolProps(row.icon as Parameters<typeof symbolProps>[0])}
              size={26}
              tintColor={on ? colors.primary : colors.foreground}
              style={{ width: 26, height: 26 }}
            />
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 18,
                  lineHeight: 24,
                  color: on ? colors.primary : colors.foreground,
                }}
              >
                {row.title}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 16,
                  lineHeight: 22,
                  color: colors.mutedForeground,
                }}
              >
                {row.line}
              </Text>
            </View>
            {on ? (
              <SymbolView
                {...symbolProps("checkmark.circle.fill")}
                size={24}
                tintColor={colors.primary}
                style={{ width: 24, height: 24 }}
              />
            ) : null}
          </Pressable>
        );
      })}
      {error ? <Note tone="error">{error}</Note> : null}
    </View>
  );
}

export const AUDIENCE_ERROR = "Choose who can see this.";
