import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { Shelf } from "@/components/ui/Shelf";
import { fonts } from "@/lib/kinds";
import { ministerName, useMinisters, type Minister } from "@/lib/ministers";
import { symbolProps } from "@/lib/symbols";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const WIDE = 164;
// The picture fills the card from side to side: 164 less the card's 12 on each side.
const FACE = 140;
const ICON = 34;
/** Icons that fit on one line under a name; any more are counted. */
const SHOWN = 3;

/** A person's profile picture as a square, or a plain person tile when there is none to show. */
export function MinisterFace({ url, size }: { url: string | null; size: number }) {
  const colors = useThemeColors();
  const { session } = useSession();
  const ring = { width: size, height: size, borderRadius: Math.round(size * 0.1) } as const;
  return url && session ? (
    <Image
      source={{ uri: url, headers: { Authorization: `Bearer ${session.access_token}` } }}
      cachePolicy="none"
      contentFit="cover"
      transition={150}
      accessibilityLabel=""
      style={{ ...ring, backgroundColor: colors.muted }}
    />
  ) : (
    <View className="items-center justify-center bg-muted" style={ring}>
      <SymbolView
        {...symbolProps("person")}
        size={Math.round(size * 0.5)}
        tintColor={colors.mutedForeground}
        style={{ width: Math.round(size * 0.5), height: Math.round(size * 0.5) }}
      />
    </View>
  );
}

/** Where a tap on a person goes: straight to their one ministry, or to the list of all of them. */
/** Every person opens their own page: that is where Contact, Amen, Follow and Add friend live. */
function openMinister(person: Minister) {
  router.push({ pathname: "/minister/[id]", params: { id: person.id } });
}

function MinisterCard({ person }: { person: Minister }) {
  const colors = useThemeColors();
  const name = ministerName(person);
  const extra = person.offers.length - SHOWN;
  return (
    <Pressable
      onPress={() => openMinister(person)}
      accessibilityRole="button"
      accessibilityLabel={`${name}${person.place ? `, ${person.place}` : ""}. Offers ${person.offers
        .map((offer) => offer.title)
        .join(", ")}`}
      className="min-h-[264px] items-center gap-stack rounded-card bg-card p-item active:bg-secondary"
    >
      <MinisterFace url={person.photoUrl} size={FACE} />
      <View className="items-center self-stretch">
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 18,
            lineHeight: 23,
            color: colors.foreground,
            textAlign: "center",
          }}
        >
          {name}
        </Text>
        {person.place ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
              textAlign: "center",
            }}
          >
            {person.place}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center justify-center gap-inline">
        {person.offers.slice(0, SHOWN).map((offer) => (
          <KindBadge key={offer.id} kind="ministries" iconId={offer.wayId} size={ICON} />
        ))}
        {extra > 0 ? (
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
            }}
          >
            +{extra}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The home page's row of people offering their service: picture, name, then icons for what they offer. */
export function MinisterShelf({ zip = "" }: { zip?: string }) {
  const colors = useThemeColors();
  const ministers = useMinisters(zip);
  // With nobody offering anything yet the row is left out; the buttons above it start the first one.
  if (ministers.people?.length === 0 && !zip) return null;
  return (
    <View className="mt-group gap-item">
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
        People offering to serve
      </Text>
      {ministers.people?.length === 0 ? (
        <Text
          className="px-margin"
          style={{
            fontFamily: fonts.body,
            fontSize: 17,
            lineHeight: 23,
            color: colors.mutedForeground,
          }}
        >
          Nobody is offering to serve near {zip} yet.
        </Text>
      ) : ministers.people ? (
        <Shelf
          data={ministers.people}
          keyExtractor={(person) => person.id}
          itemWidth={WIDE}
          accessibilityLabel="People offering their service"
          renderItem={(person) => <MinisterCard person={person} />}
        />
      ) : ministers.status === "failed" ? (
        <View className="items-start gap-stack px-margin">
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 17,
              lineHeight: 23,
              color: colors.foreground,
            }}
          >
            We couldn't load the people offering to serve. Check your connection and try again.
          </Text>
          <TextLink label="Try again" onPress={() => void ministers.reload()} />
        </View>
      ) : (
        <View className="flex-row gap-item px-margin" accessibilityLabel="Loading">
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              className="min-h-[264px] items-center gap-stack rounded-card bg-card p-item"
              style={{ width: WIDE }}
            >
              <View
                className="bg-muted"
                style={{ width: FACE, height: FACE, borderRadius: Math.round(FACE * 0.1) }}
              />
              <View className="h-[16px] w-2/3 rounded-control bg-muted" />
              <View className="h-[12px] w-1/2 rounded-control bg-muted" />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
