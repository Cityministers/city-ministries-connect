import { Image } from "expo-image";
import { ScrollView, useWindowDimensions, View } from "react-native";

import { KindIcon } from "@/components/KindIcon";
import { VideoTile } from "@/components/VideoTile";
import type { EventItem } from "@/lib/events";
import { READABLE_WIDTH } from "@/lib/layout";
import { radius, useThemeColors } from "@/lib/theme";

type Tile = { key: string; source: number | { uri: string }; video: boolean; url: string };

/** An event's photos and videos in order: a sample's bundled pictures, or what its church added. */
export function eventTiles(event: EventItem): Tile[] {
  if (event.pictures)
    return event.pictures.map((source, i) => ({ key: `p${i}`, source, video: false, url: "" }));
  return event.media.map((m) => ({
    key: m.id,
    source: { uri: m.url },
    video: m.video,
    url: m.url,
  }));
}

/**
 * The gallery on an event's page. One upload fills the width; several sit side by side and swipe,
 * with the next one peeking in so it is clear there is more.
 */
export function EventGallery({ event }: { event: EventItem }) {
  const { width: screen } = useWindowDimensions();
  const tiles = eventTiles(event);
  if (tiles.length === 0) return null;
  const room = Math.min(screen, READABLE_WIDTH) - 40;
  const width = tiles.length === 1 ? room : Math.round(room * 0.86);
  // The height is set before anything loads, so the title below never jumps.
  const height = Math.round(width * 0.66);
  const shown = tiles.map((tile, index) => {
    const label = `${event.title}, ${tile.video ? "video" : "photo"} ${index + 1} of ${tiles.length}`;
    return tile.video ? (
      <VideoTile key={tile.key} url={tile.url} label={label} width={width} height={height} />
    ) : (
      <Image
        key={tile.key}
        source={tile.source}
        contentFit="cover"
        transition={150}
        accessibilityLabel={label}
        className="bg-muted"
        style={{ width, height, borderRadius: radius.card }}
      />
    );
  });
  if (tiles.length === 1) return <View>{shown}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + 12}
      decelerationRate="fast"
      accessibilityLabel={`${event.title}: ${tiles.length} photos and videos`}
      // Reaches both screen edges while the first picture still lines up with the title.
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
    >
      {shown}
    </ScrollView>
  );
}

/** The hosting church's picture as a small square, or the church mark when it has none. */
export function HostFace({ event, size = 40 }: { event: EventItem; size?: number }) {
  const colors = useThemeColors();
  const style = { width: size, height: size, borderRadius: 10 };
  if (event.hostPhotoUrl)
    return (
      <Image
        source={{ uri: event.hostPhotoUrl }}
        contentFit="cover"
        transition={150}
        accessibilityLabel={`${event.host} picture`}
        className="bg-muted"
        style={style}
      />
    );
  return (
    <View className="items-center justify-center bg-secondary" style={style} aria-hidden>
      <KindIcon kind="churches" size={Math.round(size * 0.55)} color={colors.foreground} />
    </View>
  );
}
