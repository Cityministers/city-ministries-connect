import { Image } from "expo-image";
import { router } from "expo-router";
import { CalendarHeart } from "lucide-react-native";
import { FlatList, Pressable, Text, View } from "react-native";
import { Note } from "@/components/Form";
import {
  eventWhen,
  sampleEvents,
  SHOW_EVENT_SAMPLES,
  useEvents,
  type EventItem,
} from "@/lib/events";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";
/** An event's picture, or a plain calendar tile when it has none; the height is fixed so nothing jumps. */
export function EventPicture({
  event,
  height,
  rounded = 0,
}: {
  event: EventItem;
  height: number;
  rounded?: number;
}) {
  const colors = useThemeColors();
  if (event.picture)
    return (
      <Image
        source={event.picture}
        contentFit="cover"
        transition={150}
        accessibilityLabel={`Picture for ${event.title}`}
        style={{ width: "100%", height, borderRadius: rounded, backgroundColor: colors.muted }}
      />
    );
  return (
    <View
      className="items-center justify-center bg-muted"
      style={{ height, borderRadius: rounded }}
    >
      <CalendarHeart size={44} color={colors.mutedForeground} strokeWidth={1.5} />
    </View>
  );
}

/** The home page's events; with `zip`, only real events in that area (the samples have no place). */
export function EventShelf({ zip = "" }: { zip?: string }) {
  const colors = useThemeColors();
  const { events, failed, waiting, retry } = useEvents(zip);
  const samples = SHOW_EVENT_SAMPLES && !zip;
  const items = [...events, ...(samples ? sampleEvents() : [])];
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
            className="w-[264px] overflow-hidden rounded-control bg-card active:bg-secondary"
          >
            <EventPicture event={item} height={148} />
            <View className="gap-stack p-inset">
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
              {item.description ? (
                <Text
                  numberOfLines={2}
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 15,
                    lineHeight: 20,
                    color: colors.mutedForeground,
                  }}
                >
                  {item.description}
                </Text>
              ) : null}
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
            </View>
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
      ) : waiting && !samples ? (
        <View
          className="mx-margin h-[340px] rounded-control bg-muted"
          accessibilityLabel="Loading events"
        />
      ) : items.length === 0 ? (
        <View className="px-margin">
          <Note>
            {zip
              ? `No upcoming events near ${zip} yet.`
              : "Upcoming church events will appear here."}
          </Note>
        </View>
      ) : null}
    </View>
  );
}
