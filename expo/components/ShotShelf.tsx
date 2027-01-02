import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, Text, View } from "react-native";

import { Note, TextLink } from "@/components/Form";
import { fonts } from "@/lib/kinds";
import { sampleShots, shotLength, SHOW_SHOT_SAMPLES, useShots, type ShotItem } from "@/lib/shots";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const CARD = { width: 116, height: 200 } as const;

/** What a shot's card and page show for its picture: a sample's bundled one, or the video's own still. */
export function shotPicture(shot: ShotItem): number | { uri: string } | null {
  return shot.picture ?? (shot.coverUrl ? { uri: shot.coverUrl } : null);
}

/** The first card of the row: the gold plus that starts a new shot. */
function AddCard() {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add a story"
      onPress={() => router.push("/shots/new")}
      className="items-center justify-center gap-item rounded-card border border-border bg-card active:opacity-80"
      style={CARD}
    >
      <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-primary">
        <SymbolView
          {...symbolProps("plus")}
          size={26}
          tintColor={colors.primaryForeground}
          style={{ width: 26, height: 26 }}
        />
      </View>
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 16,
          lineHeight: 21,
          color: colors.foreground,
          textAlign: "center",
        }}
      >
        Add a story
      </Text>
    </Pressable>
  );
}

/** One shot: a tall picture with its length above and who posted it below. */
function ShotCard({ shot, caption }: { shot: ShotItem; caption?: string }) {
  const colors = useThemeColors();
  const picture = shotPicture(shot);
  const name = shot.mine ? "You" : shot.author || "A neighbor";
  // A dark band keeps the words readable over any picture.
  const band = `${colors.background}CC`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${shot.title}, by ${name}, ${shotLength(shot.seconds)}${
        shot.waiting ? ", waiting for approval" : ""
      }${shot.sample ? ", Sample story" : ""}`}
      onPress={() => router.push({ pathname: "/shots/[id]", params: { id: shot.id } })}
      className="overflow-hidden rounded-card border border-border bg-card active:opacity-80"
      style={CARD}
    >
      {picture ? (
        <Image
          source={picture}
          contentFit="cover"
          transition={150}
          accessible={false}
          style={{ width: "100%", height: "100%", backgroundColor: colors.muted }}
        />
      ) : (
        <View className="flex-1 items-center justify-center bg-muted">
          <SymbolView
            {...symbolProps("play.circle")}
            size={44}
            tintColor={colors.mutedForeground}
            style={{ width: 44, height: 44 }}
          />
        </View>
      )}
      <View
        className="absolute left-[8px] top-[8px] flex-row items-center gap-[4px] rounded-full px-[8px] py-[3px]"
        style={{ backgroundColor: band }}
      >
        <SymbolView
          {...symbolProps("play.fill")}
          size={11}
          tintColor={colors.foreground}
          style={{ width: 11, height: 11 }}
        />
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 13,
            lineHeight: 17,
            color: colors.foreground,
          }}
        >
          {shotLength(shot.seconds)}
        </Text>
      </View>
      <View
        className="absolute bottom-0 left-0 right-0 px-[8px] py-[6px]"
        style={{ backgroundColor: band }}
      >
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 15,
            lineHeight: 19,
            color: shot.waiting ? colors.primary : colors.foreground,
          }}
        >
          {shot.waiting ? "Waiting for approval" : (caption ?? name)}
        </Text>
      </View>
    </Pressable>
  );
}

/** The home page's row of shots, the plus first; with `zip`, only real shots in that area. */
export function ShotShelf({ zip = "" }: { zip?: string }) {
  const colors = useThemeColors();
  const { shots, status, retry } = useShots(zip);
  const samples = SHOW_SHOT_SAMPLES && !zip;
  const items = [...(shots ?? []), ...(samples ? sampleShots() : [])];
  return (
    <View className="mt-item gap-item">
      <Text
        accessibilityRole="header"
        className="px-margin"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Stories
      </Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
        ListHeaderComponent={<AddCard />}
        ListHeaderComponentStyle={{ marginRight: items.length ? 10 : 0 }}
        ListFooterComponent={
          status === "loading" && !samples ? (
            <View
              className="rounded-card bg-muted"
              style={CARD}
              accessibilityLabel="Loading stories"
            />
          ) : undefined
        }
        renderItem={({ item }) => <ShotCard shot={item} />}
      />
      {status === "failed" ? (
        <View className="px-margin">
          <Note>Stories couldn’t load.</Note>
          <TextLink label="Try again" onPress={retry} />
        </View>
      ) : status === "ready" && items.length === 0 ? (
        <View className="px-margin">
          <Note>
            {zip ? `No stories near ${zip} yet.` : "Neighbors' short videos will appear here."}
          </Note>
        </View>
      ) : null}
    </View>
  );
}

/** A member's own row of videos on their profile; nothing at all when they have none. */
export function PersonShots({ person }: { person: string }) {
  const colors = useThemeColors();
  const { shots } = useShots("", "", person);
  if (!shots?.length) return null;
  return (
    <View className="gap-item">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Videos
      </Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={shots}
        keyExtractor={(item) => item.id}
        // Reaches past the page's side padding so cards slide off the screen edge.
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
        renderItem={({ item }) => <ShotCard shot={item} caption={item.title} />}
      />
    </View>
  );
}
