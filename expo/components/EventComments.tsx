import { router } from "expo-router";
import { useCallback, useEffect, useState, type RefObject } from "react";
import { Text, TextInput, View, type TextInputInstance } from "react-native";

import { Action, Note, TextLink } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import {
  addEventComment,
  ApiError,
  listEventComments,
  removeEventComment,
  type ListEventCommentsOutput,
} from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { SAMPLE_COMMENTS, type EventItem } from "@/lib/events";
import { fonts } from "@/lib/kinds";
import { eventLimits } from "@/lib/limits";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

type Comment = ListEventCommentsOutput["comments"][number];

/** An event's comments, newest first, with the box to add one. */
export function EventComments({
  event,
  inputRef,
  onCount,
}: {
  event: EventItem;
  inputRef: RefObject<TextInputInstance | null>;
  onCount: (count: number) => void;
}) {
  const colors = useThemeColors();
  const toast = useToast();
  const { session, loading } = useSession();
  const who = session?.user.id;
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState("");

  const load = useCallback(() => {
    if (loading) return;
    if (event.sample) {
      setComments(
        SAMPLE_COMMENTS.map((c, i) => ({
          ...c,
          createdAt: new Date(Date.now() - (i + 1) * 3 * 3600_000).toISOString(),
          mine: false,
          canRemove: false,
        })),
      );
      return;
    }
    setFailed(false);
    listEventComments({ id: event.id })
      .then((r) => setComments(r.comments))
      .catch(() => setFailed(true));
    // `who`: what a member may remove depends on who is asking.
  }, [event.id, event.sample, loading, who]);
  useEffect(load, [load]);

  function keep(next: Comment[]) {
    setComments(next);
    onCount(next.length);
  }

  async function post() {
    const words = body.trim();
    setError("");
    if (words.length < eventLimits.comment.min) return setError("Write your comment first.");
    if (event.sample)
      return toast.show({ message: "This is a sample event. Comments work on real events." });
    if (!session) return goSignIn(`/events/${event.id}`);
    setBusy(true);
    try {
      const added = await addEventComment({ id: event.id, body: words });
      keep([added, ...(comments ?? [])]);
      setBody("");
    } catch (problem) {
      setError(
        problem instanceof ApiError && problem.status === 403
          ? "You can't comment on this event."
          : problem instanceof ApiError && problem.status === 404
            ? "This event is no longer available."
            : "Your comment wasn't posted. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const before = comments ?? [];
    keep(before.filter((c) => c.id !== id));
    setAsking("");
    try {
      await removeEventComment({ id });
      toast.show({ message: "Comment removed" });
    } catch {
      keep(before);
      toast.show({ message: "The comment wasn't removed. Try again." });
    }
  }

  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;
  return (
    <View className="gap-item">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Comments
      </Text>
      <View className="gap-stack">
        <TextInput
          ref={inputRef}
          accessibilityLabel="Write a comment"
          placeholder="Write a comment"
          placeholderTextColor={colors.mutedForeground}
          value={body}
          onChangeText={setBody}
          multiline
          maxLength={eventLimits.comment.max}
          className="min-h-[88px] rounded-control bg-card px-inset py-item"
          style={{
            ...line,
            color: colors.foreground,
            borderWidth: 1,
            borderColor: colors.border,
            textAlignVertical: "top",
          }}
        />
        {error ? <Note tone="error">{error}</Note> : null}
        <Action label="Post comment" kind="quiet" busy={busy} onPress={() => void post()} />
      </View>
      {failed ? (
        <View className="items-start gap-stack">
          <Note tone="plain">The comments couldn't load.</Note>
          <TextLink label="Try again" onPress={load} />
        </View>
      ) : !comments ? (
        <View className="gap-stack" accessibilityLabel="Loading comments">
          <View className="h-[72px] rounded-control bg-muted" />
          <View className="h-[72px] rounded-control bg-muted" />
        </View>
      ) : comments.length === 0 ? (
        <Note>No comments yet. Be the first to say something.</Note>
      ) : (
        comments.map((c) => (
          <View key={c.id} className="gap-stack rounded-control bg-card p-inset">
            <View className="flex-row items-baseline gap-stack">
              <Text
                className="flex-1"
                style={{ ...line, fontFamily: fonts.bodyBold, color: colors.foreground }}
              >
                {c.author}
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.mutedForeground }}>
                {when(c.createdAt)}
              </Text>
            </View>
            <Text style={{ ...line, color: colors.foreground }}>{c.body}</Text>
            {asking === c.id ? (
              <View className="flex-row flex-wrap items-center gap-item">
                <TextLink label="Yes, remove comment" onPress={() => void remove(c.id)} />
                <TextLink label="Keep" onPress={() => setAsking("")} />
              </View>
            ) : c.canRemove ? (
              <TextLink label="Remove" onPress={() => setAsking(c.id)} />
            ) : !event.sample ? (
              <TextLink
                label="Report"
                onPress={() =>
                  session
                    ? router.push({
                        pathname: "/report/[kind]/[id]",
                        params: { kind: "comment", id: c.id },
                      })
                    : goSignIn(`/events/${event.id}`)
                }
              />
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}
