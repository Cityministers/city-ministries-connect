import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { CalendarHeart, Mail, MessageCircle } from "lucide-react-native";
import type { ReactNode } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { eventTiles, HostFace } from "@/components/EventMedia";
import { KindIcon } from "@/components/KindIcon";
import { useToast } from "@/components/ui/Toast";
import { useEventAmen } from "@/lib/event-amen";
import { Note } from "@/components/Form";
import {
  eventWhen,
  sampleEvents,
  SHOW_EVENT_SAMPLES,
  useEvents,
  type EventItem,
} from "@/lib/events";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
/** An event's first picture, or a plain calendar tile when it has none; the height is fixed so nothing jumps. */
export function EventPicture({ event, height }: { event: EventItem; height: number }) {
  const colors = useThemeColors();
  const tiles = eventTiles(event);
  const first = tiles.find((tile) => !tile.video);
  return (
    <View>
      {first ? (
        <Image
          source={first.source}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`Picture for ${event.title}`}
          style={{ width: "100%", height, backgroundColor: colors.muted }}
        />
      ) : (
        <View className="items-center justify-center bg-muted" style={{ height }}>
          <CalendarHeart size={44} color={colors.mutedForeground} strokeWidth={1.5} />
        </View>
      )}
      {tiles.length > 1 ? (
        <View
          className="absolute bottom-2 right-2 rounded-full bg-background/80 px-3 py-1"
          accessibilityLabel={`${tiles.length} photos and videos`}
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.foreground }}>
            {`1 / ${tiles.length}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function CardButton({
  label,
  text,
  on = false,
  wide = false,
  icon,
  onPress,
}: {
  label: string;
  text: string;
  on?: boolean;
  wide?: boolean;
  icon: (color: string) => ReactNode;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const tint = on ? colors.primary : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={
        on
          ? "min-h-[44px] flex-row items-center justify-center gap-1 rounded-control bg-primary/15 px-1 active:opacity-80"
          : "min-h-[44px] flex-row items-center justify-center gap-1 rounded-control bg-secondary px-1 active:opacity-80"
      }
      style={{ flexGrow: wide ? 1.7 : 1, flexBasis: 0 }}
    >
      <View className="shrink-0">{icon(tint)}</View>
      {text ? (
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: tint }}>
          {text}
        </Text>
      ) : null}
    </Pressable>
  );
}

function EventCard({ item }: { item: EventItem }) {
  const colors = useThemeColors();
  const toast = useToast();
  const amen = useEventAmen(item);
  const open = () => router.push({ pathname: "/events/[id]", params: { id: item.id } });
  return (
    <View className="w-[264px] overflow-hidden rounded-control bg-card">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}${item.sample ? ", Sample event" : ""}`}
        onPress={open}
        // Fills the card, so every card's buttons sit along the same bottom line.
        className="flex-1 active:opacity-80"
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
          <View className="flex-row items-center gap-stack">
            <HostFace event={item} />
            <Text
              className="flex-1"
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.foreground,
              }}
            >
              {item.host}
            </Text>
          </View>
        </View>
      </Pressable>
      <View className="flex-row gap-stack px-inset pb-inset">
        <CardButton
          label={`Amen, ${amen.amens}${amen.amened ? ". You said Amen. Tap to take it back" : ""}`}
          text={String(amen.amens)}
          on={amen.amened}
          icon={(color) => <KindIcon kind="prayers" size={20} color={color} />}
          onPress={amen.toggle}
        />
        <CardButton
          label={`Comments, ${item.comments}`}
          text={String(item.comments)}
          icon={(color) => <MessageCircle size={20} color={color} />}
          onPress={open}
        />
        <CardButton
          wide
          label={`Message ${item.host}`}
          text="Message"
          icon={(color) => <Mail size={20} color={color} />}
          onPress={() =>
            item.sample
              ? toast.show({ message: "This is a sample event. Messages work on real events." })
              : item.mine
                ? toast.show({ message: "This is your own event." })
                : router.push({ pathname: "/events/contact/[id]", params: { id: item.id } })
          }
        />
      </View>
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
          className="mx-margin h-[420px] rounded-control bg-muted"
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
