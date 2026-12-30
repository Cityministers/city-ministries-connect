import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { decideJoinRequest, listJoinRequests, type ListJoinRequestsOutput } from "@/lib/api.gen";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Request = ListJoinRequestsOutput["requests"][number];

function Requests({ churchId }: { churchId: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [requests, setRequests] = useState<Request[] | undefined>();
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setRequests((await listJoinRequests({ churchId })).requests);
    } catch {
      setFailed(true);
    }
  }, [churchId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  async function decide(request: Request, decision: "approve" | "decline") {
    // Answered at once on screen; put back if the answer didn't reach the server.
    setRequests((list) => list?.filter((r) => r.id !== request.id));
    try {
      await decideJoinRequest({ churchId, requestId: request.id, decision });
      toast.show({
        message: decision === "approve" ? `${request.name} is now a member` : "Request declined",
      });
    } catch {
      toast.show({ message: "That didn't go through. Try again." });
      void reload();
    }
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={requests ?? []}
      keyExtractor={(request) => request.id}
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 12,
      }}
      ListHeaderComponent={
        <View className="gap-stack pb-stack">
          <Heading>Join requests</Heading>
          <Note>People you accept become members and can see what you keep for members.</Note>
        </View>
      }
      ListEmptyComponent={
        failed ? (
          <View className="gap-item">
            <Note tone="plain">
              We couldn't load the requests. Check your connection and try again.
            </Note>
            <Action label="Try again" onPress={() => void reload()} />
          </View>
        ) : requests ? (
          <Note tone="plain">
            Nobody is waiting. When someone taps Request to join on your church's page, they appear
            here.
          </Note>
        ) : (
          <View className="gap-item" accessibilityLabel="Loading">
            <View className="h-[120px] rounded-control bg-muted" />
            <View className="h-[120px] rounded-control bg-muted" />
          </View>
        )
      }
      renderItem={({ item }) => (
        <View className="gap-item rounded-control bg-card p-inset">
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 18,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {item.name}
          </Text>
          <View className="flex-row gap-item">
            <View className="flex-1">
              <Action label="Accept" onPress={() => void decide(item, "approve")} />
            </View>
            <View className="flex-1">
              <Action label="Decline" kind="quiet" onPress={() => void decide(item, "decline")} />
            </View>
          </View>
        </View>
      )}
    />
  );
}

export default function ChurchRequestsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <Requests churchId={id} />}</AuthGate>;
}
