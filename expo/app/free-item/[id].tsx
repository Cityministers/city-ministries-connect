import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TextLink } from "@/components/Form";
import { FreePhoto } from "@/components/FreeShelf";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { closeFreeItem } from "@/lib/api.gen";
import { dropFree, sampleFreeItem, useFreeItems } from "@/lib/free";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

/** One free item: its photo, what it is, who is giving it away and where. */
export default function FreeItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const sample = sampleFreeItem(id);
  const free = useFreeItems("", id);
  const item = free.items?.find((entry) => entry.id === id);

  // Once it is taken, reported or its giver is blocked, there is nothing left to show here.
  const shown = useRef(false);
  if (item) shown.current = true;
  const gone = !sample && free.status === "ready" && !item;
  useEffect(() => {
    if (gone && shown.current && router.canGoBack()) router.back();
  }, [gone]);

  async function taken() {
    dropFree(id);
    toast.show({ message: "Marked as taken" });
    try {
      await closeFreeItem({ id });
    } catch {
      toast.show({ message: "We couldn't mark it as taken. Try again." });
      void free.reload();
    }
  }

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
      {sample ? (
        <>
          <FreePhoto
            source={sample.source}
            label={`Photo of ${sample.title}`}
            height={260}
          />
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: fonts.display,
              fontSize: 30,
              lineHeight: 37,
              color: colors.foreground,
            }}
          >
            {sample.title}
          </Text>
          <Text style={{ ...line, color: colors.mutedForeground }}>
            Sample free item — fictional details for testing.
          </Text>
          <Text style={{ ...line, fontSize: 18, lineHeight: 26, color: colors.foreground }}>
            {sample.description}
          </Text>
          <View className="gap-inline">
            <Text style={{ ...line, color: colors.mutedForeground }}>
              {`Offered by ${sample.giver} · ${sample.place}`}
            </Text>
            <Text style={{ ...line, color: colors.mutedForeground }}>
              Free — nobody should ask you for money.
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-x-group">
            <TextLink
              label="Report this item"
              onPress={() =>
                toast.show({ message: "This is a sample item. Reporting works on real items." })
              }
            />
            <TextLink
              label="Block this member"
              onPress={() =>
                toast.show({ message: "This is a sample item. Blocking works on real items." })
              }
            />
          </View>
        </>
      ) : item ? (
        <>
          <FreePhoto
            url={item.photoUrl}
            label={`Photo of ${item.title}`}
            height={item.photoUrl ? 260 : 140}
          />
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: fonts.display,
              fontSize: 30,
              lineHeight: 37,
              color: colors.foreground,
            }}
          >
            {item.title}
          </Text>
          {item.description ? (
            <Text style={{ ...line, fontSize: 18, lineHeight: 26, color: colors.foreground }}>
              {item.description}
            </Text>
          ) : null}
          <View className="gap-inline">
            <Text style={{ ...line, color: colors.mutedForeground }}>
              {item.mine
                ? "Offered by you"
                : item.giver
                  ? `Offered by ${item.giver}`
                  : "Offered by a member"}
              {item.place ? ` · ${item.place}` : ""}
            </Text>
            <Text style={{ ...line, color: colors.mutedForeground }}>
              Free — nobody should ask you for money.
            </Text>
          </View>
          {item.church ? (
            <TextLink
              label={`See ${item.church.name}`}
              onPress={() =>
                router.push({ pathname: "/church/[id]", params: { id: item.church!.id } })
              }
            />
          ) : null}
          {item.mine ? (
            <Button className="min-h-[56px]" onPress={() => void taken()}>
              Mark as taken
            </Button>
          ) : (
            <View className="flex-row flex-wrap gap-x-group">
              <TextLink
                label="Report this item"
                onPress={() => router.push(`/report/free/${item.id}`)}
              />
              <TextLink
                label="Block this member"
                onPress={() => router.push(`/block/free/${item.id}`)}
              />
            </View>
          )}
        </>
      ) : free.status === "loading" ? (
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[260px] rounded-card bg-muted" />
          <View className="h-[28px] w-2/3 rounded-control bg-muted" />
          <View className="h-[16px] w-full rounded-control bg-muted" />
        </View>
      ) : (
        <View className="items-start gap-item">
          <Text style={{ ...line, color: colors.foreground }}>
            {free.status === "failed"
              ? "We couldn't load this item. Check your connection and try again."
              : "This item is no longer listed."}
          </Text>
          {free.status === "failed" ? (
            <Button onPress={() => void free.reload()}>Try again</Button>
          ) : (
            <Button onPress={() => router.dismissTo("/")}>Back to home</Button>
          )}
        </View>
      )}
    </ScrollView>
  );
}
