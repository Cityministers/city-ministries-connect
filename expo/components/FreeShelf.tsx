import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { TextLink } from "@/components/Form";
import { Shelf } from "@/components/ui/Shelf";
import {
  SAMPLE_FREE_ITEMS,
  SHOW_FREE_SAMPLES,
  useFreeItems,
  type FreeListing,
  type SampleFreeItem,
} from "@/lib/free";
import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const WIDE = 200;
const TALL = 150;

function SampleCard({ sample }: { sample: SampleFreeItem }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/free-item/[id]", params: { id: sample.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Sample free item: ${sample.title}`}
      className="min-h-[44px] active:opacity-80"
    >
      <Image
        source={sample.source}
        contentFit="cover"
        transition={150}
        accessibilityLabel=""
        style={{ width: "100%", height: TALL, borderRadius: 14, backgroundColor: colors.muted }}
      />
    </Pressable>
  );
}

/** A free item's picture, or a plain gift tile when it has none; the size is fixed so nothing jumps. */
export function FreePhoto({
  url = null,
  source,
  label,
  height,
  rounded = 14,
}: {
  url?: string | null;
  source?: number;
  label: string;
  height: number;
  rounded?: number;
}) {
  const colors = useThemeColors();
  const imageSource = source ?? (url ? { uri: url } : null);
  return imageSource ? (
    <Image
      source={imageSource}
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
      <View className="flex-row items-center gap-item px-margin">
        <Text
          className="flex-1"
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post free item"
          onPress={() => router.push("/free/new")}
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
      {SHOW_FREE_SAMPLES && !zip ? (
        <Shelf<FreeListing | SampleFreeItem>
          data={[...(free.items ?? []), ...SAMPLE_FREE_ITEMS]}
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
    </View>
  );
}
