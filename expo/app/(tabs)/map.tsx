import { useMemo, useState } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CityMap } from "@/components/CityMap";
import type { Pin } from "@/components/CityMap.shared";
import { FeedList } from "@/components/Feed";
import { PinCard } from "@/components/PinCard";
import { SegmentedControl } from "@/components/native";
import { useFeed } from "@/lib/feed";
import { kinds, type Kind } from "@/lib/kinds";

const layers: { label: string; value: Kind }[] = [
  { label: kinds.ministries.title, value: "ministries" },
  { label: kinds.needs.title, value: "needs" },
  { label: kinds.prayers.title, value: "prayers" },
  { label: kinds.churches.title, value: "churches" },
];

export default function MapScreen() {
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
            author: p.author,
            authorPhotoUrl: p.authorPhotoUrl,
            personId: p.personId,
            mine: p.mine,
          }));
    return rows.flatMap((row) =>
      row.lat !== null && row.lng !== null
        ? [{ ...row, kind, lat: row.lat, lng: row.lng }]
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
        {picked ? <PinCard pin={picked} /> : null}
      </View>

      <FeedList key={kind} kind={kind} feed={feed} bare />
    </View>
  );
}
