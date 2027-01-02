import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";

import { CityMap } from "@/components/CityMap";
import { PORTLAND, type Pin } from "@/components/CityMap.shared";
import { TextLink } from "@/components/Form";
import { PinCard } from "@/components/PinCard";
import { SearchField } from "@/components/SearchField";
import { Button } from "@/components/ui/Button";
import { useFeed } from "@/lib/feed";
import { usePlace } from "@/lib/home-search";
import { fonts, type Kind, type Post } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

const MAP_TALL = 320;

function postPins(kind: Kind, posts: Post[] | undefined): Pin[] {
  return (posts ?? []).flatMap((p) =>
    p.lat !== null && p.lng !== null
      ? [
          {
            id: p.id,
            kind,
            title: p.title,
            lat: p.lat,
            lng: p.lng,
            iconId: p.wayId ?? null,
            author: p.author,
            authorPhotoUrl: p.authorPhotoUrl,
            personId: p.personId,
            mine: p.mine,
          },
        ]
      : [],
  );
}

/**
 * The home page's map. It opens on Portland, Oregon and moves to whatever place is typed above it,
 * or to a full ZIP code typed in the page's own search.
 */
export function HomeMap({ zip }: { zip: string }) {
  const colors = useThemeColors();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const [selected, setSelected] = useState<Pin | null>(null);
  // Emptying the field takes the map back to where it started.
  useEffect(() => {
    if (!text.trim()) setAsked("");
  }, [text]);
  const q = asked || (zip.length === 5 ? zip : "");
  const found = usePlace(q);
  const center = found.place ?? PORTLAND;

  const ministries = useFeed("ministries");
  const needs = useFeed("needs");
  const prayers = useFeed("prayers");
  const churches = useFeed("churches");
  const pins = useMemo<Pin[]>(() => {
    return [
      ...(churches.data?.churches ?? []).flatMap((c) =>
        c.lat !== null && c.lng !== null
          ? [
              {
                id: c.id,
                kind: "churches" as const,
                title: c.name,
                lat: c.lat,
                lng: c.lng,
                iconId: c.iconId ?? null,
              },
            ]
          : [],
      ),
      ...postPins("prayers", prayers.data?.posts),
      ...postPins("needs", needs.data?.posts),
      ...postPins("ministries", ministries.data?.posts),
    ];
  }, [ministries.data, needs.data, prayers.data, churches.data]);
  const picked = selected && pins.some((pin) => pin.id === selected.id) ? selected : null;

  const go = () => {
    const next = text.trim();
    if (next.length >= 2) setAsked(next);
  };
  const note = { fontFamily: fonts.body, fontSize: 17, lineHeight: 23 } as const;

  return (
    <View className="mt-group gap-item px-margin">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Community map
      </Text>
      <View className="flex-row items-center gap-stack">
        <View className="flex-1">
          <SearchField
            value={text}
            onChange={setText}
            onSubmit={go}
            placeholder="ZIP, or city and country"
            label="Move the map to a ZIP code, or a city and country"
          />
        </View>
        <Button className="min-h-[52px] min-w-[64px]" onPress={go} accessibilityLabel="Show on map">
          Go
        </Button>
      </View>
      <View accessibilityLiveRegion="polite" className="items-start gap-inline">
        {found.status === "missing" ? (
          <Text style={{ ...note, color: colors.foreground }}>
            We couldn't find “{q}”. Try a ZIP code, or a city with its country, such as “Lagos,
            Nigeria”.
          </Text>
        ) : found.status === "failed" ? (
          <>
            <Text style={{ ...note, color: colors.foreground }}>
              We couldn't look that place up. Check your connection and try again.
            </Text>
            <TextLink label="Try again" onPress={found.retry} />
          </>
        ) : (
          <Text style={{ ...note, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}>
            {found.status === "looking"
              ? `Finding ${q}…`
              : found.status === "found"
                ? `Showing ${q}`
                : "Showing Portland, OR"}
          </Text>
        )}
      </View>
      <View className="overflow-hidden rounded-card bg-card" style={{ height: MAP_TALL }}>
        <CityMap
          pins={pins}
          selectedId={picked?.id ?? null}
          onSelect={setSelected}
          center={center}
          embedded
        />
      </View>
      {picked ? <PinCard pin={picked} /> : null}
    </View>
  );
}
