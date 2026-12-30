import { router } from "expo-router";
import { FlatList, Pressable, Text, View } from "react-native";
import { Note } from "@/components/Form";
import { eventWhen, sampleEvents, SHOW_EVENT_SAMPLES, useEvents } from "@/lib/events";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";
export function EventShelf() {
  const colors = useThemeColors();
  const { events, failed, waiting, retry } = useEvents();
  const items = [...events, ...(SHOW_EVENT_SAMPLES ? sampleEvents() : [])];
  return (
    <View className="mt-item gap-item">
      <View className="flex-row items-center gap-item px-margin">
        <Text
          accessibilityRole="header"
          className="flex-1"
          style={{
            fontFamily: fonts.display,
            fontSize: 22,
            lineHeight: 28,
            color: colors.foreground,
          }}
        >
          Community events
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post community event"
          onPress={() => router.push("/events/new")}
          className="min-h-[44px] min-w-[64px] items-center justify-center rounded-control bg-primary px-item active:opacity-80"
        >
          <Text
            style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}
          >
            Post
          </Text>
        </Pressable>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.title}${item.sample ? ", Sample event" : ""}`}
            onPress={() => router.push({ pathname: "/events/[id]", params: { id: item.id } })}
            className="w-[264px] min-h-[208px] gap-stack rounded-control bg-card p-inset active:bg-secondary"
          >
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 15,
                lineHeight: 20,
                color: colors.primary,
              }}
            >
              {eventWhen(item)}
            </Text>
            <Text
              style={{
                fontFamily: fonts.display,
                fontSize: 22,
                lineHeight: 28,
                color: colors.foreground,
              }}
            >
              {item.title}
            </Text>
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.foreground,
              }}
            >
              {item.host}
            </Text>
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 15,
                lineHeight: 20,
                color: colors.mutedForeground,
              }}
            >
              {item.city}
            </Text>
            {item.sample ? (
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 13,
                  lineHeight: 18,
                  color: colors.mutedForeground,
                }}
              >
                Sample event
              </Text>
            ) : null}
          </Pressable>
        )}
      />
      {failed ? (
        <View className="px-margin">
          <Note>Real events couldn’t load.</Note>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry community events"
            onPress={retry}
            className="min-h-[44px] justify-center active:opacity-80"
          >
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primary }}>
              Try again
            </Text>
          </Pressable>
        </View>
      ) : waiting && !SHOW_EVENT_SAMPLES ? (
        <View
          className="mx-margin h-[208px] rounded-control bg-muted"
          accessibilityLabel="Loading events"
        />
      ) : items.length === 0 ? (
        <View className="px-margin">
          <Note>Upcoming church events will appear here.</Note>
        </View>
      ) : null}
    </View>
  );
}
