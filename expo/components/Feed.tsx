import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { KindBadge } from "@/components/KindBadge";
import { useFeed, type FeedState, type SearchBy } from "@/lib/feed";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Row = { id: string; title: string; line: string; where: string; iconId: string | null };

function Skeleton() {
  return (
    <View className="gap-item px-margin" accessibilityLabel="Loading">
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} className="flex-row items-center gap-item py-stack">
          <View className="h-[48px] w-[48px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[16px] w-2/3 rounded-control bg-muted" />
            <View className="h-[12px] w-full rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

type FeedHandle = FeedState & { retry: () => void; refresh: () => void };

type Filter = { value: SearchBy; label: string; hint: string };

/** What each list can be searched by. Needs are not tied to a church, so they have no church filter. */
function filtersFor(kind: Kind): Filter[] {
  const title = kinds[kind].title.toLowerCase();
  const filters: Filter[] = [
    { value: "any", label: "All", hint: `Search ${title}` },
    { value: "zip", label: "ZIP code", hint: "Type a ZIP or postal code" },
    { value: "city", label: "City", hint: "Type a city" },
  ];
  if (kind === "churches")
    filters.push({ value: "name", label: "Name", hint: "Type a church name" });
  if (kind === "prayers")
    filters.push({ value: "church", label: "Church", hint: "Type a church name" });
  return filters;
}

type SearchControls = {
  text: string;
  onText: (text: string) => void;
  by: SearchBy;
  onBy: (by: SearchBy) => void;
};

/** The search field and what it looks in, under the screen's title and post button. */
function SearchBar({ kind, search }: { kind: Kind; search: SearchControls }) {
  const colors = useThemeColors();
  const filters = filtersFor(kind);
  const current = filters.find((f) => f.value === search.by) ?? filters[0]!;
  return (
    <View className="gap-item px-margin pb-inset">
      <View className="min-h-[52px] flex-row items-center gap-stack rounded-control bg-input pl-item">
        <SymbolView
          {...symbolProps("magnifyingglass")}
          size={22}
          tintColor={colors.mutedForeground}
          style={{ width: 22, height: 22 }}
        />
        <TextInput
          value={search.text}
          onChangeText={search.onText}
          placeholder={current.hint}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel={`Search ${kinds[kind].title.toLowerCase()}`}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          className="min-h-[52px] flex-1"
          style={{
            fontFamily: fonts.body,
            fontSize: 18,
            color: colors.foreground,
            outlineStyle: "solid",
            outlineWidth: 0,
          }}
        />
        {search.text ? (
          <Pressable
            onPress={() => search.onText("")}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            className="min-h-[52px] min-w-[48px] items-center justify-center active:opacity-60"
          >
            <SymbolView
              {...symbolProps("xmark.circle.fill")}
              size={22}
              tintColor={colors.mutedForeground}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
        ) : (
          <View className="w-[12px]" />
        )}
      </View>
      <View
        className="flex-row flex-wrap gap-stack"
        accessibilityRole="radiogroup"
        accessibilityLabel="Search by"
      >
        {filters.map((filter) => {
          const on = filter.value === search.by;
          return (
            <Pressable
              key={filter.value}
              onPress={() => search.onBy(filter.value)}
              accessibilityRole="radio"
              accessibilityLabel={filter.label}
              accessibilityState={{ selected: on }}
              className={
                on
                  ? "min-h-[44px] min-w-[56px] items-center justify-center rounded-control bg-primary px-item active:opacity-80"
                  : "min-h-[44px] min-w-[56px] items-center justify-center rounded-control bg-secondary px-item active:opacity-80"
              }
            >
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 16,
                  lineHeight: 21,
                  color: on ? colors.primaryForeground : colors.foreground,
                }}
              >
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** One tab: a kind of thing, newest first, straight on the ground, with a search under its title. */
export function Feed({ kind }: { kind: Kind }) {
  const [text, setText] = useState("");
  const [by, setBy] = useState<SearchBy>("any");
  // The list follows the typing a moment behind, so each keystroke is not its own request.
  const [q, setQ] = useState("");
  useEffect(() => {
    const next = text.trim();
    if (!next) {
      setQ("");
      return;
    }
    const timer = setTimeout(() => setQ(next), 350);
    return () => clearTimeout(timer);
  }, [text]);
  const feed = useFeed(kind, q ? { q, by } : undefined);
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FeedList
        kind={kind}
        feed={feed}
        search={{ text, onText: setText, by, onBy: setBy }}
        searched={q}
      />
    </KeyboardAvoidingView>
  );
}

/**
 * The rows of one kind. `bare` drops the screen title and top room, for a list that sits under something else.
 * `search` puts the search field under the title; `searched` is the text the rows on screen answer.
 */
export function FeedList({
  kind,
  feed,
  bare = false,
  search,
  searched = "",
}: {
  kind: Kind;
  feed: FeedHandle;
  bare?: boolean;
  search?: SearchControls;
  searched?: string;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const k = kinds[kind];

  const rows: Row[] =
    kind === "churches"
      ? (feed.data?.churches ?? []).map((c) => ({
          id: c.id,
          title: c.name,
          line: c.description,
          where: c.place,
          iconId: c.iconId ?? null,
        }))
      : (feed.data?.posts ?? []).map((p) => ({
          id: p.id,
          title: p.title,
          line: p.body,
          where: p.place,
          iconId: p.wayId ?? null,
        }));

  const header = (
    <View>
      <View className="flex-row items-center justify-between gap-item px-margin pb-inset">
        <Text
          className="flex-1"
          style={{
            fontFamily: fonts.display,
            fontSize: 34,
            lineHeight: 41,
            color: colors.foreground,
          }}
        >
          {k.title}
        </Text>
        {kind === "needs" || kind === "prayers" || kind === "churches" ? (
          <Pressable
            onPress={() =>
              kind === "churches"
                ? router.push("/new-church")
                : router.push({
                    pathname: "/new/[kind]",
                    params: { kind: kind === "needs" ? "need" : "prayer" },
                  })
            }
            accessibilityRole="button"
            className="min-h-[48px] items-center justify-center rounded-control bg-primary px-inset active:opacity-80"
          >
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.primaryForeground,
              }}
            >
              {kind === "churches"
                ? "Register a church"
                : kind === "needs"
                  ? "Post a Need"
                  : "Post a Prayer"}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {search ? <SearchBar kind={kind} search={search} /> : null}
    </View>
  );

  const empty =
    feed.status === "loading" ? (
      <Skeleton />
    ) : feed.status === "failed" ? (
      <View className="items-start gap-item px-margin pt-inset">
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}
        >
          {`We couldn't load ${k.title.toLowerCase()}. Check your connection and try again.`}
        </Text>
        <Pressable
          onPress={feed.retry}
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-control bg-primary px-margin active:opacity-80"
        >
          <Text
            style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}
          >
            Try again
          </Text>
        </Pressable>
      </View>
    ) : searched && search ? (
      <View className="items-start gap-item px-margin pt-inset">
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}
        >
          {`No ${k.title.toLowerCase()} match "${searched}". Try another ZIP code, city or name.`}
        </Text>
        <Pressable
          onPress={() => search.onText("")}
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-control bg-primary px-margin active:opacity-80"
        >
          <Text
            style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}
          >
            Show all
          </Text>
        </Pressable>
      </View>
    ) : (
      <View className="px-margin pt-inset">
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 17,
            lineHeight: 22,
            color: colors.mutedForeground,
          }}
        >
          {k.empty}
        </Text>
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={rows}
      keyExtractor={(row) => row.id}
      ListHeaderComponent={bare ? undefined : header}
      ListEmptyComponent={empty}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        ...readable,
        paddingTop: bare ? 0 : Platform.OS === "ios" ? 16 : insets.top + 16,
        paddingBottom: Platform.OS === "web" ? clearance : 16,
      }}
      refreshControl={
        <RefreshControl
          refreshing={feed.refreshing}
          onRefresh={feed.refresh}
          tintColor={colors.primary}
        />
      }
      ItemSeparatorComponent={() => (
        <View
          className="h-hairline bg-border"
          style={{ marginLeft: 20 + 48 + 12, marginRight: 20 }}
        />
      )}
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            kind === "churches"
              ? router.push({ pathname: "/church/[id]", params: { id: item.id } })
              : router.push({ pathname: "/post/[kind]/[id]", params: { kind, id: item.id } })
          }
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.where}`}
          className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
        >
          <KindBadge kind={kind} iconId={item.iconId} />
          <View className="flex-1 gap-inline">
            <Text
              numberOfLines={1}
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.foreground,
              }}
            >
              {item.title}
            </Text>
            {item.line ? (
              <Text
                numberOfLines={2}
                style={{
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 20,
                  color: colors.mutedForeground,
                }}
              >
                {item.line}
              </Text>
            ) : null}
            {item.where ? (
              <Text style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: k.tone }}>
                {item.where}
              </Text>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}
