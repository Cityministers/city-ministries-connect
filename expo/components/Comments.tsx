import { router } from "expo-router";
import { useCallback, useEffect, useState, type RefObject } from "react";
import { Pressable, Text, TextInput, View, type TextInputInstance } from "react-native";

import { Action, Note, TextLink } from "@/components/Form";
import { openPerson } from "@/components/PosterRow";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { fonts } from "@/lib/kinds";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

export type Comment = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canRemove: boolean;
  /** Opens the writer's page, when they have one. */
  personId?: string | null;
};

/** What the comments sit under, and how they are read and written. */
export type CommentsOf = {
  id: string;
  /** A sample keeps its comments on the screen only. */
  sample: boolean;
  /** "event" or "item", for the messages. */
  noun: string;
  /** Where a visitor comes back to after signing in. */
  path: string;
  /** How a comment here is named to the report page. */
  reportKind: string;
  samples: readonly { id: string; author: string; body: string }[];
  max: number;
  list: (id: string) => Promise<Comment[]>;
  add: (id: string, body: string) => Promise<Comment>;
  remove: (commentId: string) => Promise<unknown>;
};

/** The comments under a post, newest first, with the box to add one. */
export function Comments({
  of,
  inputRef,
  onCount,
}: {
  of: CommentsOf;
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
  const { id, sample, list, samples } = of;

  const load = useCallback(() => {
    if (loading) return;
    if (sample) {
      setComments(
        samples.map((c, i) => ({
          ...c,
          createdAt: new Date(Date.now() - (i + 1) * 3 * 3600_000).toISOString(),
          mine: false,
          canRemove: false,
        })),
      );
      return;
    }
    setFailed(false);
    list(id)
      .then(setComments)
      .catch(() => setFailed(true));
    // `who`: what a member may remove depends on who is asking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sample, loading, who]);
  useEffect(load, [load]);

  function keep(next: Comment[]) {
    setComments(next);
    onCount(next.length);
  }

  async function post() {
    const words = body.trim();
    setError("");
    if (words.length < 1) return setError("Write your comment first.");
    if (sample)
      return toast.show({
        message: `This is a sample ${of.noun}. Comments work on real ${of.noun}s.`,
      });
    if (!session) return goSignIn(of.path);
    setBusy(true);
    try {
      const added = await of.add(id, words);
      keep([added, ...(comments ?? [])]);
      setBody("");
    } catch (problem) {
      setError(
        problem instanceof ApiError && problem.status === 403
          ? `You can't comment on this ${of.noun}.`
          : problem instanceof ApiError && problem.status === 404
            ? `This ${of.noun} is no longer available.`
            : "Your comment wasn't posted. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(commentId: string) {
    const before = comments ?? [];
    keep(before.filter((c) => c.id !== commentId));
    setAsking("");
    try {
      await of.remove(commentId);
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
          maxLength={of.max}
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
            <View className="flex-row items-center gap-stack">
              {c.personId && !c.mine ? (
                <Pressable
                  className="min-h-[44px] flex-1 justify-center active:opacity-60"
                  onPress={() => openPerson(c.personId!)}
                  accessibilityRole="link"
                  accessibilityLabel={`${c.author}. Open their profile`}
                >
                  <Text style={{ ...line, fontFamily: fonts.bodyBold, color: colors.primary }}>
                    {c.author}
                  </Text>
                </Pressable>
              ) : (
                <Text
                  className="flex-1"
                  style={{ ...line, fontFamily: fonts.bodyBold, color: colors.foreground }}
                >
                  {c.author}
                </Text>
              )}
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
            ) : !sample ? (
              <TextLink
                label="Report"
                onPress={() =>
                  session
                    ? router.push({
                        pathname: "/report/[kind]/[id]",
                        params: { kind: of.reportKind, id: c.id },
                      })
                    : goSignIn(of.path)
                }
              />
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}
