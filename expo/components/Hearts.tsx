import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Note, TextLink } from "@/components/Form";
import { getHearts, type GetHeartsOutput } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { fonts } from "@/lib/kinds";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

const FIVE = [1, 2, 3, 4, 5] as const;

/** Five hearts, filled up to `value` (rounded to the nearest whole heart). */
export function HeartRow({ value, size = 22 }: { value: number; size?: number }) {
  const colors = useThemeColors();
  const full = Math.round(value);
  return (
    <View
      className="flex-row gap-inline"
      accessible
      accessibilityLabel={`${value.toFixed(1)} out of 5 hearts`}
    >
      {FIVE.map((n) => (
        <SymbolView
          key={n}
          {...symbolProps(n <= full ? "heart.fill" : "heart")}
          size={size}
          tintColor={n <= full ? colors.primary : colors.mutedForeground}
          style={{ width: size, height: size }}
        />
      ))}
    </View>
  );
}

/** Five hearts to tap: how many the member gives. */
export function HeartPicker({ value, onChange }: { value: number; onChange: (hearts: number) => void }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row" accessibilityRole="radiogroup" accessibilityLabel="How many hearts">
      {FIVE.map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          accessibilityRole="radio"
          accessibilityLabel={`${n} ${n === 1 ? "heart" : "hearts"}`}
          accessibilityState={{ checked: value === n }}
          aria-checked={value === n}
          className="min-h-[52px] min-w-[52px] items-center justify-center active:opacity-60"
        >
          <SymbolView
            // Remounted when it fills: the filled icon set is only fetched when an icon first appears.
            key={n <= value ? "on" : "off"}
            {...symbolProps(n <= value ? "heart.fill" : "heart")}
            size={34}
            tintColor={n <= value ? colors.primary : colors.mutedForeground}
            style={{ width: 34, height: 34 }}
          />
        </Pressable>
      ))}
    </View>
  );
}

/** A person's hearts, read again whenever their page comes back into view. */
export function useHearts(id: string | undefined) {
  const { session, loading } = useSession();
  const who = session?.user.id ?? "visitor";
  const [state, setState] = useState<{ key: string; hearts: GetHeartsOutput }>();
  const key = `${who}:${id ?? ""}`;
  useFocusEffect(
    useCallback(() => {
      if (loading || !id) return;
      let live = true;
      getHearts({ id })
        .then((hearts) => {
          if (live) setState({ key, hearts });
        })
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, [loading, id, key]),
  );
  return state?.key === key ? state.hearts : undefined;
}

/** The hearts under a person's picture: the average and how many people left them. */
export function HeartSummary({ hearts }: { hearts: GetHeartsOutput | undefined }) {
  const colors = useThemeColors();
  if (!hearts) return <View className="h-[24px] w-[150px] rounded-control bg-muted" />;
  const line = { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.mutedForeground } as const;
  return (
    <View className="items-center gap-inline">
      <HeartRow value={hearts.hearts ?? 0} />
      <Text style={line}>
        {hearts.hearts === null
          ? "No hearts yet"
          : `${hearts.hearts.toFixed(1)} · ${hearts.reviews} ${hearts.reviews === 1 ? "review" : "reviews"}`}
      </Text>
    </View>
  );
}

/** What people who received something from this person wrote, newest first. */
export function HeartNotes({ hearts, path }: { hearts: GetHeartsOutput | undefined; path: string }) {
  const colors = useThemeColors();
  const { session } = useSession();
  if (!hearts || hearts.reviews === 0) return null;
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;
  return (
    <View className="gap-stack">
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.foreground }}
      >
        Hearts
      </Text>
      <Note>Only someone who received a free item or a service from this person can leave hearts.</Note>
      {!session ? (
        <TextLink label="Sign in to read what people wrote" onPress={() => goSignIn(path)} />
      ) : (
        hearts.notes.map((note) => (
          <View key={note.id} className="gap-stack rounded-control bg-card p-inset">
            <View className="flex-row items-center gap-stack">
              <Text
                className="flex-1"
                numberOfLines={1}
                style={{ ...line, fontFamily: fonts.bodyBold, color: colors.foreground }}
              >
                {note.author}
              </Text>
              <HeartRow value={note.hearts} size={18} />
            </View>
            {note.note ? <Text style={{ ...line, color: colors.foreground }}>{note.note}</Text> : null}
            <View className="flex-row items-center justify-between">
              <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.mutedForeground }}>
                {when(note.createdAt)}
              </Text>
              <TextLink
                label="Report"
                onPress={() =>
                  router.push({ pathname: "/report/[kind]/[id]", params: { kind: "heartNote", id: note.id } })
                }
              />
            </View>
          </View>
        ))
      )}
    </View>
  );
}
