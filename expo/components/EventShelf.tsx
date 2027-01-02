import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, Text, View } from "react-native";
import { Note } from "@/components/Form";
import {
  sampleEvents,
  SHOW_EVENT_SAMPLES,
  useEvents,
  type EventItem,
} from "@/lib/events";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A home page event card carries only the title; everything else the church added shows once it is opened. */
function EventCard({ item }: { item: EventItem }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}${item.sample ? ", Sample event" : ""}`}
      onPress={() => router.push({ pathname: "/events/[id]", params: { id: item.id } })}
      className="min-h-[96px] w-[220px] justify-center rounded-control border border-border bg-card p-inset active:opacity-80"
    >
      <Text
        style={{
          fontFamily: fonts.display,
          fontSize: 20,
          lineHeight: 26,
          color: colors.foreground,
        }}
      >
        {item.title}
      </Text>
    </Pressable>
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
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
        >
          <SymbolView
            {...symbolProps("plus")}
            size={24}
            tintColor={colors.primaryForeground}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        renderItem={({ item }) => <EventCard item={item} />}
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
          className="mx-margin h-[96px] rounded-control bg-muted"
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
