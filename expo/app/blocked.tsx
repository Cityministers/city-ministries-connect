import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { useBlocked, type Blocked } from "@/lib/blocks";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

function since(iso: string): string {
  return `Blocked ${new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function BlockedRow({ member, onUnblock }: { member: Blocked; onUnblock: () => void }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-item rounded-card bg-card p-inset">
      <View className="flex-1 gap-inline">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 19,
            lineHeight: 25,
            color: colors.foreground,
          }}
        >
          {member.name}
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
          }}
        >
          {since(member.blockedAt)}
        </Text>
      </View>
      <Pressable
        onPress={onUnblock}
        accessibilityRole="button"
        accessibilityLabel={`Unblock ${member.name}`}
        className="min-h-[48px] min-w-[96px] items-center justify-center rounded-control bg-secondary px-inset active:opacity-80"
      >
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          Unblock
        </Text>
      </Pressable>
    </View>
  );
}

function BlockedList() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { members, status, reload, unblock } = useBlocked();

  async function release(member: Blocked) {
    const done = await unblock(member);
    toast.show({
      message: done
        ? `${member.name} is unblocked`
        : "We couldn't unblock them. Check your connection and try again.",
    });
  }

  const empty =
    status === "failed" ? (
      <View className="gap-item">
        <Note tone="plain">
          We couldn't load your blocked members. Check your connection and try again.
        </Note>
        <Action label="Try again" onPress={() => void reload()} />
      </View>
    ) : status === "ready" ? (
      <Note tone="plain">
        You haven't blocked anyone. To block a member, open one of their posts and choose Block this
        member.
      </Note>
    ) : (
      <View className="gap-item" accessibilityLabel="Loading">
        {[0, 1].map((i) => (
          <View key={i} className="h-[80px] rounded-card bg-muted" />
        ))}
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={members ?? []}
      keyExtractor={(member) => member.id}
      renderItem={({ item }) => <BlockedRow member={item} onUnblock={() => void release(item)} />}
      ListHeaderComponent={<Heading>Blocked members</Heading>}
      ListHeaderComponentStyle={{ paddingBottom: 16 }}
      ListEmptyComponent={empty}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
    />
  );
}

export default function BlockedScreen() {
  return <AuthGate>{() => <BlockedList />}</AuthGate>;
}
