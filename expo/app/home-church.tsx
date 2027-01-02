import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { SearchField } from "@/components/SearchField";
import { useToast } from "@/components/ui/Toast";
import { useHomeChurch, type HomeChurch } from "@/lib/home-church";
import { useChurchSearch } from "@/lib/home-search";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

const SHOWN = 8;

/** The member connects the church they belong to; the home button in the header then opens it. */
function HomeChurchForm() {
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
    const ok = await home.choose(church);
    if (!ok) return toast.show({ message: "That didn't save. Check your connection and try again." });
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
      {home.church === undefined ? (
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
          <Action
            label="Open my church"
            onPress={() => router.push({ pathname: "/church/[id]", params: { id: home.church!.id } })}
          />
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
        {!q ? null : search.failed ? (
          <View className="items-start gap-stack">
            <Note tone="plain">The search didn't work. Check your connection.</Note>
            <TextLink label="Try again" onPress={search.retry} />
          </View>
        ) : !search.churches ? (
          <View className="h-[64px] rounded-control bg-muted" accessibilityLabel="Searching" />
        ) : search.churches.length === 0 ? (
          <View className="items-start gap-stack">
            <Note>No church by that name is listed yet.</Note>
            <TextLink label="Register a church" onPress={() => router.push("/new-church")} />
          </View>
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
    </FormScreen>
  );
}

export default function HomeChurchScreen() {
  return <AuthGate>{() => <HomeChurchForm />}</AuthGate>;
}
