import type { ReactNode } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddButton } from "@/components/AddButton";
import { Action, Note, TextLink } from "@/components/Form";
import { SearchField } from "@/components/SearchField";
import type { SearchBy } from "@/lib/feed";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

export type SectionFilter = { value: SearchBy; label: string; hint: string };

/** The search field and filter chips shared by the full section pages. */
export function SectionSearch({
  text,
  onText,
  by,
  onBy,
  filters,
  label,
  autoFocus = false,
  add,
}: {
  text: string;
  onText: (text: string) => void;
  by: SearchBy;
  onBy: (by: SearchBy) => void;
  filters: readonly SectionFilter[];
  label: string;
  autoFocus?: boolean;
  /** The round plus beside the search field, starting a new post of this kind. */
  add?: { label: string; onPress: () => void };
}) {
  const colors = useThemeColors();
  const current = filters.find((filter) => filter.value === by) ?? filters[0]!;
  return (
    <View className="gap-item pb-inset">
      <View className="flex-row items-center gap-stack">
        <View className="flex-1">
          <SearchField
            value={text}
            onChange={onText}
            placeholder={current.hint}
            label={label}
            autoFocus={autoFocus}
          />
        </View>
        {add ? <AddButton label={add.label} onPress={add.onPress} size={52} /> : null}
      </View>
      <View
        className="flex-row flex-wrap gap-stack"
        accessibilityRole="radiogroup"
        accessibilityLabel="Search by"
      >
        {filters.map((filter) => {
          const on = filter.value === by;
          return (
            <PressableChip
              key={filter.value}
              label={filter.label}
              on={on}
              onPress={() => onBy(filter.value)}
              onColor={colors.primaryForeground}
              offColor={colors.foreground}
            />
          );
        })}
      </View>
    </View>
  );
}

function PressableChip({
  label,
  on,
  onPress,
  onColor,
  offColor,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  onColor: string;
  offColor: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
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
          color: on ? onColor : offColor,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** A searchable, paged grid. Cards stay the same components used by the home shelves. */
export function SectionList<T>({
  items,
  status,
  next,
  loadingMore,
  moreFailed,
  onRetry,
  onMore,
  search,
  empty,
  error,
  columns,
  width,
  keyExtractor,
  renderCard,
}: {
  items: readonly T[] | undefined;
  status: "loading" | "ready" | "failed";
  next: string | null;
  loadingMore: boolean;
  moreFailed: boolean;
  onRetry: () => void;
  onMore: () => void;
  search: ReactNode;
  empty: string;
  error: string;
  columns: number;
  width: number;
  keyExtractor: (item: T) => string;
  renderCard: (item: T, width: number) => ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        key={columns}
        data={items ?? []}
        numColumns={columns}
        keyExtractor={keyExtractor}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 32,
          flexGrow: 1,
        }}
        columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
        ListHeaderComponent={search ? <>{search}</> : undefined}
        renderItem={({ item }) => (
          <View style={{ width, marginBottom: 12 }}>{renderCard(item, width)}</View>
        )}
        ListEmptyComponent={
          status === "loading" ? (
            <View className="gap-item" accessibilityLabel="Loading">
              {[0, 1, 2, 3].map((index) => (
                <View key={index} className="h-[160px] rounded-card bg-muted" />
              ))}
            </View>
          ) : status === "failed" ? (
            <View className="items-start gap-stack">
              <Note>{error}</Note>
              <TextLink label="Try again" onPress={onRetry} />
            </View>
          ) : (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 17,
                lineHeight: 24,
                color: colors.mutedForeground,
              }}
            >
              {empty}
            </Text>
          )
        }
        ListFooterComponent={
          next || loadingMore || moreFailed ? (
            <View className="gap-stack pt-stack">
              {moreFailed ? <Note>More couldn’t load. Check your connection and try again.</Note> : null}
              <Action
                label={moreFailed ? "Try again" : "Load more"}
                kind="outline"
                busy={loadingMore}
                onPress={onMore}
              />
            </View>
          ) : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}
