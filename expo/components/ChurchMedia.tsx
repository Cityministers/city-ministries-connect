import { Image } from "expo-image";
import { ScrollView, useWindowDimensions, View } from "react-native";

import { VideoTile } from "@/components/VideoTile";
import type { ChurchProfile } from "@/lib/church";
import { READABLE_WIDTH } from "@/lib/layout";
import { radius } from "@/lib/theme";

/**
 * A church's uploaded photos and videos, shown above its name. One upload fills the width;
 * several sit side by side and swipe, with the next one peeking in so it is clear there is more.
 */
export function ChurchMedia({ media, name }: { media: ChurchProfile["media"]; name: string }) {
  const { width: screen } = useWindowDimensions();
  if (media.length === 0) return null;
  const room = Math.min(screen, READABLE_WIDTH) - 40;
  const width = media.length === 1 ? room : Math.round(room * 0.86);
  // The height is set before anything loads, so the name below never jumps.
  const height = Math.round(width * 0.66);
  const tiles = media.map((item, index) => {
    const label = `${name}, ${item.kind === "video" ? "video" : "photo"} ${index + 1} of ${media.length}`;
    return item.kind === "video" ? (
      <VideoTile key={item.url} url={item.url} label={label} width={width} height={height} />
    ) : (
      <Image
        key={item.url}
        source={{ uri: item.url }}
        contentFit="cover"
        transition={150}
        accessibilityLabel={label}
        className="bg-muted"
        style={{ width, height, borderRadius: radius.card }}
      />
    );
  });
  if (media.length === 1) return <View>{tiles}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + 12}
      decelerationRate="fast"
      accessibilityLabel={`${name}: ${media.length} photos and videos`}
      // Reaches both screen edges while the first upload still lines up with the name.
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
    >
      {tiles}
    </ScrollView>
  );
}
