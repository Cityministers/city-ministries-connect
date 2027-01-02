import { HeartNotes, HeartRow, HeartSummary, useHearts } from "@/components/Hearts";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, Note, TextLink } from "@/components/Form";
import { KindIcon } from "@/components/KindIcon";
import { KindBadge } from "@/components/KindBadge";
import { MinisterFace } from "@/components/MinisterShelf";
import { ProfilePosts } from "@/components/ProfilePosts";
import { PersonShots } from "@/components/ShotShelf";
import { Choice, PersonActions, symbol } from "@/components/PersonActions";
import { useToast } from "@/components/ui/Toast";
import { counted } from "@/lib/counts";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { ministerName, sampleMinister, useMinisters, type Minister } from "@/lib/ministers";
import { useThemeColors } from "@/lib/theme";

/** The buttons under a sample person: the same layout as a member's, each saying it is a sample. */
function SampleActions({ amens }: { amens: number }) {
  const toast = useToast();
  const sampleOnly = (what: string) => () =>
    toast.show({ message: `This is a sample profile. ${what} on real profiles.` });
  return (
    <View className="gap-stack">
      <Note>Sample profile</Note>
      <Action label="Message" onPress={sampleOnly("Messages work")} />
      <View className="flex-row flex-wrap gap-stack">
        <Choice
          label={counted("Amen", amens)}
          icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
          onPress={sampleOnly("Amen works")}
        />
        <Choice label="Follow" icon={symbol("bell")} onPress={sampleOnly("Following works")} />
        <Choice
          label="Add friend"
          icon={symbol("person.badge.plus")}
          onPress={sampleOnly("Friend requests work")}
        />
        <Choice
          label="Share"
          icon={symbol("square.and.arrow.up")}
          onPress={sampleOnly("Sharing works")}
        />
      </View>
    </View>
  );
}

/** One person and everything they offer; each row opens that ministry. */
export default function MinisterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sample = sampleMinister(id);
  // A sample lives only in the app, so the server is never asked about it.
  return sample ? <PersonPage person={sample} status="ready" /> : <MemberPage id={id} />;
}

function MemberPage({ id }: { id: string }) {
  const ministers = useMinisters("", id);
  // A new post changes which ministry names a person, so any of theirs finds them.
  const person = ministers.people?.find(
    (entry) => entry.id === id || entry.offers.some((offer) => offer.id === id),
  );
  return (
    <PersonPage person={person} status={ministers.status} reload={() => void ministers.reload()} />
  );
}

function PersonPage({
  person,
  status,
  reload,
}: {
  person: Minister | undefined;
  status: "ready" | "failed" | "loading";
  reload?: () => void;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const ministers = { status, reload: reload ?? (() => undefined) };
  const home = useHome();
  const hearts = useHearts(person && !person.picture ? person.id : undefined);
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      {person ? (
        <>
          <View className="items-center gap-stack">
            <MinisterFace url={person.photoUrl} picture={person.picture} size={160} enlarge />
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fonts.display,
                fontSize: 30,
                lineHeight: 37,
                color: colors.foreground,
                textAlign: "center",
              }}
            >
              {ministerName(person)}
            </Text>
            {person.place ? (
              <Text style={{ ...line, color: colors.mutedForeground }}>{person.place}</Text>
            ) : null}
            {person.picture ? <HeartRow value={5} /> : <HeartSummary hearts={hearts} />}
          </View>
          {person.picture ? (
            <SampleActions amens={person.offers.length * 4 + 3} />
          ) : (
            <PersonActions
              id={person.id}
              name={ministerName(person)}
              shareText={[
                person.offers.length > 0
                  ? `${ministerName(person)}${person.place ? ` in ${person.place}` : ""} is offering ${person.offers
                      .map((offer) => offer.title)
                      .join(", ")} on City Ministers.`
                  : `${ministerName(person)} is on City Ministers.`,
                home.data?.siteUrl,
              ]
                .filter(Boolean)
                .join(" ")}
            />
          )}
          {person.offers.length > 0 ? (
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fonts.display,
                fontSize: 22,
                lineHeight: 28,
                color: colors.foreground,
              }}
            >
              Offering
            </Text>
          ) : (
            <Note>{`${ministerName(person)} hasn't posted a ministry yet.`}</Note>
          )}
          <View className="gap-stack">
            {person.offers.map((offer) => (
              <Pressable
                key={offer.id}
                onPress={() =>
                  person.picture
                    ? toast.show({
                        message: "This is a sample profile. Ministries open on real profiles.",
                      })
                    : router.push({
                        pathname: "/post/[kind]/[id]",
                        params: { kind: "ministries", id: offer.id },
                      })
                }
                accessibilityRole="button"
                accessibilityLabel={offer.title}
                className="min-h-[72px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:bg-secondary"
              >
                <KindBadge kind="ministries" iconId={offer.wayId} size={48} />
                <Text
                  className="flex-1"
                  style={{
                    fontFamily: fonts.bodyBold,
                    fontSize: 20,
                    lineHeight: 26,
                    color: colors.foreground,
                  }}
                >
                  {offer.title}
                </Text>
              </Pressable>
            ))}
          </View>
          {person.picture ? null : <ProfilePosts person={person.id} />}
          {person.picture ? null : <PersonShots person={person.id} />}
          {person.picture ? null : <HeartNotes hearts={hearts} path={`/minister/${person.id}`} />}
        </>
      ) : ministers.status === "failed" ? (
        <View className="items-start gap-stack">
          <Text style={{ ...line, color: colors.foreground }}>
            We couldn't load this person. Check your connection and try again.
          </Text>
          <TextLink label="Try again" onPress={() => void ministers.reload()} />
        </View>
      ) : ministers.status === "ready" ? (
        <Text style={{ ...line, color: colors.mutedForeground }}>
          This person's page isn't available right now.
        </Text>
      ) : (
        <View className="items-center gap-item" accessibilityLabel="Loading">
          <View className="h-[160px] w-[160px] rounded-card bg-muted" />
          <View className="h-[24px] w-1/2 rounded-control bg-muted" />
          <View className="h-[72px] self-stretch rounded-card bg-muted" />
          <View className="h-[72px] self-stretch rounded-card bg-muted" />
        </View>
      )}
    </ScrollView>
  );
}
