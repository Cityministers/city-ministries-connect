import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Action, Note, TextLink } from "@/components/Form";
import { FreePhoto } from "@/components/FreeShelf";
import { MinisterFace } from "@/components/MinisterShelf";
import { openPerson } from "@/components/PosterRow";
import { Shelf } from "@/components/ui/Shelf";
import type { GetChurchOutput } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { useHomeChurch } from "@/lib/home-church";
import { fonts } from "@/lib/kinds";
import { space, useThemeColors } from "@/lib/theme";

type Members = GetChurchOutput["members"];
type Member = Members["people"][number];
type FreeItem = GetChurchOutput["free"]["items"][number];

const WIDE = 164;
const FACE = 140;

function MemberCard({ member }: { member: Member }) {
  const colors = useThemeColors();
  const inside = (
    <>
      <MinisterFace url={member.photoUrl} size={FACE} />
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
        {member.me ? "You" : member.name}
      </Text>
    </>
  );
  const box = "min-h-[200px] items-center gap-stack rounded-card bg-card p-item";
  // Someone with no ministry posted has no page to open yet.
  return member.personId ? (
    <Pressable
      onPress={() => openPerson(member.personId!)}
      accessibilityRole="button"
      accessibilityLabel={`${member.name}. Open their profile`}
      className={`${box} active:bg-secondary`}
    >
      {inside}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={member.me ? "You" : member.name} className={box}>
      {inside}
    </View>
  );
}

/** Everyone who chose this church as their Home Church, as a row of pictures and names like the home page's. */
export function ChurchMembers({
  church,
  members,
  onChanged,
}: {
  church: { id: string; name: string; place: string };
  members: Members;
  onChanged: () => void;
}) {
  const colors = useThemeColors();
  const home = useHomeChurch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const count = members.people.length;

  async function makeHome() {
    setBusy(true);
    setError("");
    const problem = await home.choose({ id: church.id, name: church.name, place: church.place });
    setBusy(false);
    if (problem) setError(problem);
    else onChanged();
  }

  return (
    <View className="gap-item pt-group">
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.foreground }}
      >
        {count > 0 ? `Members · ${count}` : "Members"}
      </Text>
      {!members.visible ? (
        <View className="items-start gap-stack">
          <Note>Sign in to see who calls {church.name} their Home Church.</Note>
          <TextLink label="Sign in" onPress={() => goSignIn(`/church/${church.id}`)} />
        </View>
      ) : (
        <>
          {count === 0 ? (
            <Note>No one has chosen this church as their Home Church yet.</Note>
          ) : (
            <View style={{ marginHorizontal: -space.margin }}>
              <Shelf
                data={members.people}
                keyExtractor={(member) => member.ref}
                itemWidth={WIDE}
                accessibilityLabel={`Members of ${church.name}`}
                renderItem={(member) => <MemberCard member={member} />}
              />
            </View>
          )}
          {members.mine ? null : (
            <Action
              label="Make this my Home Church"
              kind="quiet"
              busy={busy}
              onPress={() => void makeHome()}
            />
          )}
          {error ? <Note tone="error">{error}</Note> : null}
        </>
      )}
    </View>
  );
}

const FREE_WIDE = 200;
const FREE_TALL = 150;

/** The church's Free items as the home page shows them: pictures in a row, each opening its own page. */
export function ChurchFreeShelf({
  items,
  staff,
  onRemove,
}: {
  items: FreeItem[];
  /** The church or a moderator, who can take an item down. */
  staff: boolean;
  onRemove: (item: FreeItem) => void;
}) {
  const colors = useThemeColors();
  return (
    <View style={{ marginHorizontal: -space.margin }}>
      <Shelf
        data={items}
        keyExtractor={(item) => item.id}
        itemWidth={FREE_WIDE}
        accessibilityLabel="Free items"
        renderItem={(item) => (
          <View className="gap-stack">
            <Pressable
              onPress={() => router.push({ pathname: "/free-item/[id]", params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Free: ${item.title}`}
              className="gap-stack active:opacity-80"
            >
              <FreePhoto url={item.photoUrl} label="" height={FREE_TALL} />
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
            </Pressable>
            {staff && !item.mine ? <TextLink label="Remove" onPress={() => onRemove(item)} /> : null}
          </View>
        )}
      />
    </View>
  );
}
