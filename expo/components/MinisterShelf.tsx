import { EnlargePhoto } from "@/components/EnlargePhoto";
import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { TextLink } from "@/components/Form";
import { Shelf } from "@/components/ui/Shelf";
import { fonts } from "@/lib/kinds";
import {
  ministerName,
  SAMPLE_MINISTERS,
  SHOW_MINISTER_SAMPLES,
  useMinisters,
  type Minister,
} from "@/lib/ministers";
import { symbolProps } from "@/lib/symbols";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const WIDE = 164;
// The picture fills the card from side to side: 164 less the card's 12 on each side.
const FACE = 140;

/** A person's profile picture as a square, or a plain person tile when there is none to show. */
export function MinisterFace({
  url,
  size,
  picture,
  enlarge = false,
}: {
  url: string | null;
  size: number;
  /** A sample's bundled picture. */
  picture?: number;
  /** On a person's own page a tap shows the picture large; elsewhere a tap opens that page. */
  enlarge?: boolean;
}) {
  const colors = useThemeColors();
  const { session } = useSession();
  const ring = { width: size, height: size, borderRadius: Math.round(size * 0.1) } as const;
  const source = picture
    ? picture
    : url && session
      ? { uri: url, headers: { Authorization: `Bearer ${session.access_token}` } }
      : null;
  const face = source ? (
    <Image
      source={source}
      {...(picture ? {} : { cachePolicy: "none" as const })}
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
  return enlarge ? <EnlargePhoto source={source}>{face}</EnlargePhoto> : face;
}

/** Where a tap on a person goes: straight to their one ministry, or to the list of all of them. */
/** Every person opens their own page: that is where Contact, Amen, Follow and Add friend live. */
function openMinister(person: Minister) {
  router.push({ pathname: "/minister/[id]", params: { id: person.id } });
}

/** A home page card carries only the picture and the name; what they offer is on their page. */
function MinisterCard({ person }: { person: Minister }) {
  const colors = useThemeColors();
  const name = ministerName(person);
  return (
    <Pressable
      onPress={() => openMinister(person)}
      accessibilityRole="button"
      accessibilityLabel={`${name}${person.picture ? ", Sample profile" : ""}`}
      className="min-h-[200px] items-center gap-stack rounded-card bg-card p-item active:bg-secondary"
    >
      <MinisterFace url={person.photoUrl} picture={person.picture} size={FACE} />
      <Text
        numberOfLines={1}
        className="self-stretch"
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
    </Pressable>
  );
}

/** The home page's row of people offering their service: picture and name. */
export function MinisterShelf({ zip = "" }: { zip?: string }) {
  const colors = useThemeColors();
  const ministers = useMinisters(zip);
  // The samples have no place, so a search by ZIP shows only real people.
  const samples = SHOW_MINISTER_SAMPLES && !zip ? SAMPLE_MINISTERS : [];
  const people = ministers.people
    ? [...ministers.people, ...samples]
    : samples.length > 0
      ? [...samples]
      : undefined;
  // With nobody offering anything yet the row is left out; the buttons above it start the first one.
  if (people?.length === 0 && !zip) return null;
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
      {people?.length === 0 ? (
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
      ) : people ? (
        <Shelf
          data={people}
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
              className="min-h-[200px] items-center gap-stack rounded-card bg-card p-item"
              style={{ width: WIDE }}
            >
              <View
                className="bg-muted"
                style={{ width: FACE, height: FACE, borderRadius: Math.round(FACE * 0.1) }}
              />
              <View className="h-[16px] w-2/3 rounded-control bg-muted" />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
