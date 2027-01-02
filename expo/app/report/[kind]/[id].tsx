import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, reportPost } from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";
import { fonts, type Kind } from "@/lib/kinds";
import { reportLimits, reportReasons } from "@/lib/limits";
import { useThemeColors } from "@/lib/theme";

// A free item sits on a church's page, so it has no list of its own to return to.
const kinds: Record<
  string,
  { api: "ministry" | "need" | "prayer" | "free" | "comment" | "freeComment" | "shot" | "shotComment" | "heartNote" | "prayerComment"; feed: Kind | null }
> = {
  ministries: { api: "ministry", feed: "ministries" },
  needs: { api: "need", feed: "needs" },
  prayers: { api: "prayer", feed: "prayers" },
  free: { api: "free", feed: null },
  // A comment sits on an event's page.
  comment: { api: "comment", feed: null },
  // And one on a free item's page.
  freeComment: { api: "freeComment", feed: null },
  shotComment: { api: "shotComment", feed: null },
  // A kind word under a prayer.
  prayerComment: { api: "prayerComment", feed: null },
  // What someone wrote with their hearts on a person's page.
  heartNote: { api: "heartNote", feed: null },
  // A shot sits in the home page's row.
  shot: { api: "shot", feed: null },
};

type ReasonId = (typeof reportReasons)[number]["id"];

function ReportForm({ kind, id }: { kind: (typeof kinds)[string]; id: string }) {
  const colors = useThemeColors();
  const toast = useToast();
  const [reason, setReason] = useState<ReasonId | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const reasonError = reason ? "" : "Choose what is wrong with this post.";
  const detailsError =
    details.trim().length < reportLimits.details.min
      ? "Tell us a little more, in at least a few words."
      : "";

  async function send() {
    setTried(true);
    if (!reason || detailsError) return;
    setBusy(true);
    setError("");
    try {
      await reportPost({ kind: kind.api, id, reason, details: details.trim() });
      if (kind.feed) refreshFeed(kind.feed);
      toast.show({
        message: "Thank you. The post is hidden while we review it.",
        duration: 6000,
      });
      // Ministries have no list page of their own: they live on the home page.
      if (!kind.feed) router.back();
      else router.dismissTo(kind.feed === "ministries" ? "/" : `/${kind.feed}`);
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 404
          ? "This post is no longer available."
          : status === 400
            ? "This is your own post. You can delete it from your account page."
            : "We couldn't send your report. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Report this post</Heading>
      <Note>
        A reported post is hidden from everyone right away and our team reviews it. If someone is in
        danger, call your local emergency number first.
      </Note>
      <View className="gap-stack" accessibilityRole="radiogroup">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          What is wrong?
        </Text>
        {reportReasons.map((item) => {
          const chosen = reason === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setReason(item.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              accessibilityLabel={item.label}
              className="min-h-[52px] flex-row items-center gap-item rounded-control bg-secondary px-inset active:opacity-80"
              style={{ borderWidth: 2, borderColor: chosen ? colors.primary : "transparent" }}
            >
              <View
                className="h-[22px] w-[22px] items-center justify-center rounded-full"
                style={{
                  borderWidth: 2,
                  borderColor: chosen ? colors.primary : colors.mutedForeground,
                }}
              >
                {chosen ? (
                  <View
                    className="h-[10px] w-[10px] rounded-full"
                    style={{ backgroundColor: colors.primary }}
                  />
                ) : null}
              </View>
              <Text
                className="flex-1"
                style={{
                  fontFamily: fonts.body,
                  fontSize: 18,
                  lineHeight: 24,
                  color: colors.foreground,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
        {tried && reasonError ? <Note tone="error">{reasonError}</Note> : null}
      </View>
      <Field
        label="What happened?"
        value={details}
        onChangeText={setDetails}
        multiline
        max={reportLimits.details.max}
        error={tried ? detailsError || undefined : undefined}
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="Send report" onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}

export default function ReportScreen() {
  const params = useLocalSearchParams<{ kind: string; id: string }>();
  const kind = kinds[params.kind];
  if (!kind) {
    return (
      <FormScreen>
        <Note tone="plain">This post can't be reported from here.</Note>
      </FormScreen>
    );
  }
  return <AuthGate>{() => <ReportForm kind={kind} id={params.id} />}</AuthGate>;
}
