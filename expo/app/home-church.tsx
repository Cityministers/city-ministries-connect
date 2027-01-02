import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { SearchField } from "@/components/SearchField";
import { useToast } from "@/components/ui/Toast";
import { goNext } from "@/lib/auth-flow";
import { emailLink, INVITE_SUBJECT, leaderInvite } from "@/lib/church-invite";
import { textLink } from "@/lib/contact-share";
import { copyText } from "@/lib/copy";
import { useHomeChurch, type HomeChurch } from "@/lib/home-church";
import { useChurchSearch } from "@/lib/home-search";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

const SHOWN = 8;

/** What a listed church looks like in the results, so an empty page still shows what to expect. */
const EXAMPLE = { name: "Grace Community Church", place: "Portland, OR 97209", iconId: "chapel" } as const;

/** The invitation for the church's leaders: copied, or typed into a new email or text for the member to send. */
function InviteLeaders() {
  const colors = useThemeColors();
  const toast = useToast();
  const words = leaderInvite();
  const sorry = (what: string) => () => toast.show({ message: `${what} couldn't open on this device.` });
  const ways = [
    {
      label: "Copy",
      says: "Copy the invitation",
      run: async () => {
        const done = await copyText(words);
        if (done !== "shared")
          toast.show({ message: done === "copied" ? "Invitation copied" : "That didn't copy. Try Email or Text." });
      },
    },
    {
      label: "Email",
      says: "Open the invitation in an email",
      run: () => Linking.openURL(emailLink(INVITE_SUBJECT, words)).catch(sorry("Email")),
    },
    {
      label: "Text",
      says: "Open the invitation in a text message",
      run: () => Linking.openURL(textLink("", words)).catch(sorry("Messages")),
    },
  ];
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 24, color: colors.foreground }}>
        Invite your church's leaders
      </Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.mutedForeground }}>
        Send this to your pastor or church office. You choose who gets it; nothing is sent until you send it.
      </Text>
      <Text
        selectable
        accessibilityLabel={`Invitation: ${words}`}
        className="rounded-control bg-secondary p-item"
        style={{ fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.foreground }}
      >
        {words}
      </Text>
      <View className="flex-row gap-stack">
        {ways.map((way) => (
          <Pressable
            key={way.label}
            onPress={() => void way.run()}
            accessibilityRole="button"
            accessibilityLabel={way.says}
            className="min-h-[48px] flex-1 items-center justify-center rounded-control bg-secondary px-stack active:opacity-70"
          >
            <Text
              numberOfLines={1}
              style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}
            >
              {way.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/**
 * The member connects the church they belong to; the home button in the header then opens it. Right after
 * sign-up (`first`) the page can be skipped, and carries on to where the member was heading.
 */
function HomeChurchForm({ first, next }: { first: boolean; next: string | undefined }) {
  const colors = useThemeColors();
  const toast = useToast();
  const home = useHomeChurch();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim().length >= 2 ? text.trim() : ""), 350);
    return () => clearTimeout(timer);
  }, [text]);
  const search = useChurchSearch(q);
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;

  async function choose(church: HomeChurch | null) {
    const before = home.church ?? null;
    const problem = await home.choose(church);
    if (problem) return toast.show({ message: problem });
    setText("");
    toast.show({
      message: church ? `${church.name} is your home church` : "Home church removed",
      ...(before && !church ? { action: { label: "Undo", onPress: () => void home.choose(before) } } : {}),
    });
  }

  return (
    <FormScreen>
      <Heading>Home Church</Heading>
      <Note>
        Connect the church you belong to. The home button at the top of the app then opens its
        page and boards.
      </Note>
      {home.failed ? (
        <View className="items-start gap-stack">
          <Note tone="plain">We couldn't check your home church. Check your connection.</Note>
          <TextLink label="Try again" onPress={() => void home.reload()} />
        </View>
      ) : home.church === undefined ? (
        <View className="h-[88px] rounded-card bg-muted" accessibilityLabel="Loading" />
      ) : home.church ? (
        <View className="gap-stack rounded-card bg-card p-inset">
          <View className="flex-row items-center gap-item">
            <KindBadge kind="churches" size={48} />
            <View className="flex-1">
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 20, lineHeight: 26, color: colors.foreground }}>
                {home.church.name}
              </Text>
              {home.church.place ? (
                <Text style={{ ...line, color: colors.mutedForeground }}>{home.church.place}</Text>
              ) : null}
            </View>
          </View>
          {first ? (
            <Action label="Continue" onPress={() => goNext(next)} />
          ) : (
            <Action
              label="Open my church"
              onPress={() => router.push({ pathname: "/church/[id]", params: { id: home.church!.id } })}
            />
          )}
          <TextLink label="Remove as my home church" onPress={() => void choose(null)} />
        </View>
      ) : (
        <Note tone="plain">You haven't connected a home church yet.</Note>
      )}

      <View className="gap-stack">
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}>
          {home.church ? "Change your home church" : "Find your church"}
        </Text>
        <SearchField
          value={text}
          onChange={setText}
          placeholder="Church name, city or ZIP code"
          label="Search for your church"
        />
        {!q ? (
          home.church ? null : (
            <View
              accessible
              accessibilityLabel={`Example of a listed church: ${EXAMPLE.name}, ${EXAMPLE.place}`}
              className="min-h-[64px] flex-row items-center gap-item rounded-control px-inset py-stack"
              style={{ borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" }}
            >
              <KindBadge kind="churches" iconId={EXAMPLE.iconId} size={40} />
              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 24, color: colors.foreground }}
                >
                  {EXAMPLE.name}
                </Text>
                <Text numberOfLines={1} style={{ ...line, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}>
                  {EXAMPLE.place}
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}>
                Example
              </Text>
            </View>
          )
        ) : search.failed ? (
          <View className="items-start gap-stack">
            <Note tone="plain">The search didn't work. Check your connection.</Note>
            <TextLink label="Try again" onPress={search.retry} />
          </View>
        ) : !search.churches ? (
          <View className="h-[64px] rounded-control bg-muted" accessibilityLabel="Searching" />
        ) : search.churches.length === 0 ? (
          <Note>No church by that name is listed yet. You can register it or invite its leaders below.</Note>
        ) : (
          search.churches.slice(0, SHOWN).map((church) => (
            <Pressable
              key={church.id}
              onPress={() => void choose({ id: church.id, name: church.name, place: church.place })}
              accessibilityRole="button"
              accessibilityLabel={`Set ${church.name} as my home church`}
              className="min-h-[64px] flex-row items-center gap-item rounded-control bg-card px-inset py-stack active:bg-secondary"
            >
              <KindBadge kind="churches" iconId={church.iconId} size={40} />
              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 24, color: colors.foreground }}
                >
                  {church.name}
                </Text>
                {church.place ? (
                  <Text numberOfLines={1} style={{ ...line, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}>
                    {church.place}
                  </Text>
                ) : null}
              </View>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.primary }}>
                {home.church?.id === church.id ? "Yours" : "Choose"}
              </Text>
            </Pressable>
          ))
        )}
      </View>

      <View className="gap-stack">
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}>
          Can't find your church?
        </Text>
        <Note>Most churches aren't listed yet. If you lead yours, register it now.</Note>
        <Action label="Register your church" kind="quiet" onPress={() => router.push("/new-church")} />
      </View>
      <InviteLeaders />
      {first && !home.church ? (
        <View className="items-center">
          <TextLink label="Skip for now" onPress={() => goNext(next)} />
        </View>
      ) : null}
    </FormScreen>
  );
}

export default function HomeChurchScreen() {
  const { first, next } = useLocalSearchParams<{ first?: string; next?: string }>();
  return <AuthGate>{() => <HomeChurchForm first={first === "1"} next={next} />}</AuthGate>;
}
