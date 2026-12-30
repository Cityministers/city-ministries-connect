import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, Heading, Note } from "@/components/Form";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

function Part({ title, text }: { title: string; text: string }) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      <Text
        style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.primary }}
      >
        {title}
      </Text>
      <Text
        style={{ fontFamily: fonts.body, fontSize: 19, lineHeight: 29, color: colors.foreground }}
      >
        {text}
      </Text>
    </View>
  );
}

export default function AboutScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const home = useHome();
  const about = home.data?.about;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 20,
      }}
    >
      {about ? (
        <>
          <Heading>{about.heading}</Heading>
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 20,
              lineHeight: 30,
              color: colors.foreground,
            }}
          >
            {about.intro}
          </Text>
          <Part title="Our mission" text={about.mission} />
          <Part title="Our vision" text={about.vision} />
        </>
      ) : home.status === "failed" ? (
        <>
          <Heading>About</Heading>
          <Note tone="plain">We couldn't load this page. Check your connection and try again.</Note>
          <Action label="Try again" onPress={home.retry} />
        </>
      ) : (
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[36px] w-2/3 rounded-control bg-muted" />
          <View className="h-[60px] rounded-control bg-muted" />
          <View className="h-[160px] rounded-card bg-muted" />
          <View className="h-[160px] rounded-card bg-muted" />
        </View>
      )}
    </ScrollView>
  );
}
