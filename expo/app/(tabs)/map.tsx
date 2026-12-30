import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CityMap } from "@/components/CityMap";
import type { Pin } from "@/components/CityMap.shared";
import { FeedList } from "@/components/Feed";
import { KindBadge } from "@/components/KindBadge";
import { SegmentedControl } from "@/components/native";
import { useFeed } from "@/lib/feed";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

const layers: { label: string; value: Kind }[] = [
  { label: kinds.ministries.title, value: "ministries" },
  { label: kinds.needs.title, value: "needs" },
  { label: kinds.prayers.title, value: "prayers" },
  { label: kinds.churches.title, value: "churches" },
];

function open(pin: Pin) {
  if (pin.kind === "churches") router.push({ pathname: "/church/[id]", params: { id: pin.id } });
  else router.push({ pathname: "/post/[kind]/[id]", params: { kind: pin.kind, id: pin.id } });
}

export default function MapScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [kind, setKind] = useState<Kind>("ministries");
  const [selected, setSelected] = useState<Pin | null>(null);
  const feeds = {
    ministries: useFeed("ministries"),
    needs: useFeed("needs"),
    prayers: useFeed("prayers"),
    churches: useFeed("churches"),
  };
  const feed = feeds[kind];

  const pins = useMemo<Pin[]>(() => {
    const rows =
      kind === "churches"
        ? (feed.data?.churches ?? []).map((c) => ({
            id: c.id,
            title: c.name,
            lat: c.lat,
            lng: c.lng,
            iconId: c.iconId ?? null,
          }))
        : (feed.data?.posts ?? []).map((p) => ({
            id: p.id,
            title: p.title,
            lat: p.lat,
            lng: p.lng,
            iconId: p.wayId ?? null,
          }));
    return rows.flatMap((row) =>
      row.lat !== null && row.lng !== null
        ? [{ id: row.id, kind, title: row.title, lat: row.lat, lng: row.lng, iconId: row.iconId }]
        : [],
    );
  }, [feed.data, kind]);

  const picked = selected && selected.kind === kind ? selected : null;

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: Platform.OS === "web" ? insets.top : 0 }}
    >
      <View style={{ height: Math.max(280, Math.round(height * 0.42)) }}>
        <CityMap pins={pins} selectedId={picked?.id ?? null} onSelect={setSelected} />
      </View>

      <View className="gap-item px-margin pb-stack pt-item">
        <SegmentedControl
          options={layers}
          value={kind}
          onChange={(next) => {
            setKind(next);
            setSelected(null);
          }}
        />
        {picked ? (
          <Pressable
            onPress={() => open(picked)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${picked.title}`}
            className="min-h-[60px] flex-row items-center gap-item rounded-control bg-card px-item py-stack active:bg-secondary"
          >
            <KindBadge kind={picked.kind} iconId={picked.iconId} size={40} />
            <Text
              numberOfLines={2}
              className="flex-1"
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.foreground,
              }}
            >
              {picked.title}
            </Text>
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 15,
                lineHeight: 20,
                color: colors.primary,
              }}
            >
              Open
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FeedList key={kind} kind={kind} feed={feed} bare />
    </View>
  );
}
