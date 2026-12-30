import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { TextLink } from "@/components/Form";
import { Button } from "@/components/ui/Button";
import { Shelf } from "@/components/ui/Shelf";
import { useFreeItems, type FreeListing } from "@/lib/free";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const WIDE = 200;
const TALL = 150;

/**
 * Sample pictures for trying out the home page's Free row. They live only in the app, never in
 * the database, and open nothing. Set SHOW_SAMPLES to false (or delete this block and
 * assets/free-samples) once real items fill the row.
 */
const SHOW_SAMPLES = true;
const SAMPLES = [
  { id: "sample-coat", label: "winter coat", source: require("../assets/free-samples/coat.jpg") },
  {
    id: "sample-chair",
    label: "wooden chair",
    source: require("../assets/free-samples/chair.jpg"),
  },
  { id: "sample-food", label: "box of food", source: require("../assets/free-samples/food.jpg") },
  { id: "sample-bike", label: "child's bike", source: require("../assets/free-samples/bike.jpg") },
  {
    id: "sample-books",
    label: "books and games",
    source: require("../assets/free-samples/books.jpg"),
  },
  { id: "sample-lamp", label: "table lamp", source: require("../assets/free-samples/lamp.jpg") },
] as const;
type Sample = (typeof SAMPLES)[number];

function SampleCard({ sample }: { sample: Sample }) {
  const colors = useThemeColors();
  return (
    <Image
      source={sample.source}
      contentFit="cover"
      transition={150}
      accessibilityLabel={`Sample picture: ${sample.label}`}
      style={{ width: "100%", height: TALL, borderRadius: 14, backgroundColor: colors.muted }}
    />
  );
}

/** A free item's picture, or a plain gift tile when it has none; the size is fixed so nothing jumps. */
export function FreePhoto({
  url,
  label,
  height,
  rounded = 14,
}: {
  url: string | null;
  label: string;
  height: number;
  rounded?: number;
}) {
  const colors = useThemeColors();
  return url ? (
    <Image
      source={{ uri: url }}
      contentFit="cover"
      transition={150}
      accessibilityLabel={label}
      style={{ width: "100%", height, borderRadius: rounded, backgroundColor: colors.muted }}
    />
  ) : (
    <View
      className="items-center justify-center bg-muted"
      style={{ width: "100%", height, borderRadius: rounded }}
    >
      <SymbolView
        {...symbolProps("gift")}
        size={Math.min(48, Math.round(height / 3))}
        tintColor={colors.mutedForeground}
        style={{
          width: Math.min(48, Math.round(height / 3)),
          height: Math.min(48, Math.round(height / 3)),
        }}
      />
    </View>
  );
}

function FreeCard({ item }: { item: FreeListing }) {
  const colors = useThemeColors();
  const where = item.church ? item.church.name : item.place;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/free-item/[id]", params: { id: item.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Free: ${item.title}${where ? `. ${where}` : ""}`}
      className="gap-stack active:opacity-80"
    >
      <FreePhoto url={item.photoUrl} label="" height={TALL} />
      <View className="gap-inline">
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 18,
            lineHeight: 23,
            color: colors.foreground,
          }}
        >
          {item.title}
        </Text>
        {where ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
            }}
          >
            {where}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The home page's Free box: pictures of what neighbors are giving away, then the button to add one. */
export function FreeShelf({ zip = "" }: { zip?: string }) {
  const colors = useThemeColors();
  const free = useFreeItems(zip);
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 23 } as const;
  return (
    <View className="mt-inset gap-item">
      <Text
        className="px-margin"
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Free
      </Text>
      {SHOW_SAMPLES && !zip ? (
        <Shelf<FreeListing | Sample>
          data={[...(free.items ?? []), ...SAMPLES]}
          keyExtractor={(item) => item.id}
          itemWidth={WIDE}
          accessibilityLabel="Free items"
          renderItem={(item) =>
            "source" in item ? <SampleCard sample={item} /> : <FreeCard item={item} />
          }
        />
      ) : !free.items && free.status !== "failed" ? (
        <View className="flex-row gap-item px-margin" accessibilityLabel="Loading">
          {[0, 1].map((i) => (
            <View key={i} className="gap-stack" style={{ width: WIDE }}>
              <View className="rounded-card bg-muted" style={{ height: TALL }} />
              <View className="h-[16px] w-2/3 rounded-control bg-muted" />
            </View>
          ))}
        </View>
      ) : !free.items ? (
        <View className="items-start gap-stack px-margin">
          <Text style={{ ...line, color: colors.foreground }}>
            We couldn't load the free items. Check your connection and try again.
          </Text>
          <TextLink label="Try again" onPress={() => void free.reload()} />
        </View>
      ) : free.items.length === 0 ? (
        <Text className="px-margin" style={{ ...line, color: colors.mutedForeground }}>
          {zip
            ? `Nothing is being given away near ${zip} yet. Post the first item.`
            : "Nothing is being given away yet. Clothes, furniture, food — post the first item."}
        </Text>
      ) : (
        <Shelf
          data={free.items}
          keyExtractor={(item) => item.id}
          itemWidth={WIDE}
          accessibilityLabel="Free items"
          renderItem={(item) => <FreeCard item={item} />}
        />
      )}
      <View className="px-margin">
        <Button className="min-h-[56px]" onPress={() => router.push("/free/new")}>
          Post free item
        </Button>
      </View>
    </View>
  );
}
