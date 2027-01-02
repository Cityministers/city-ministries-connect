import { useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, SectionList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import {
  decideBoardPost,
  decideJoinRequest,
  moderateChurchPrayer,
  removeChurchMember,
  setChurchMemberRole,
} from "@/lib/api.gen";
import {
  useChurchBoard,
  waitingCount,
  type BoardMember,
  type BoardPrayer,
  type BoardRequest,
  type ChurchBoard,
  type JoinRequest,
} from "@/lib/church-board";
import { fonts, kinds } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

type Tab = "waiting" | "people";

type Row =
  | { is: "request"; request: BoardRequest }
  | { is: "prayer"; prayer: BoardPrayer }
  | { is: "listed"; request: BoardRequest }
  | { is: "join"; join: JoinRequest }
  | { is: "member"; member: BoardMember };

type Part = { key: string; title: string; empty: string; help?: string; data: Row[] };

/** One of a card's answers. Two or three sit side by side; a long one takes its own line. */
function Answer({
  label,
  onPress,
  kind = "quiet",
  wide = false,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "quiet" | "danger";
  wide?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={
        kind === "primary"
          ? "min-h-[48px] items-center justify-center rounded-control bg-primary px-inset active:opacity-80"
          : "min-h-[48px] items-center justify-center rounded-control bg-secondary px-inset active:opacity-80"
      }
      style={wide ? { width: "100%" } : { flexGrow: 1, flexBasis: 120 }}
    >
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 17,
          lineHeight: 22,
          textAlign: "center",
          color:
            kind === "primary"
              ? colors.primaryForeground
              : kind === "danger"
                ? colors.destructive
                : colors.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Card({
  label,
  tone,
  title,
  body,
  meta,
  children,
}: {
  label?: string;
  tone?: string;
  title: string;
  body?: string;
  meta?: string;
  children?: ReactNode;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack rounded-control bg-card p-inset">
      {label ? (
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 13,
            lineHeight: 18,
            color: tone ?? colors.primary,
          }}
        >
          {label}
        </Text>
      ) : null}
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 18,
          lineHeight: 24,
          color: colors.foreground,
        }}
      >
        {title}
      </Text>
      {body ? (
        <Text
          numberOfLines={6}
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.foreground }}
        >
          {body}
        </Text>
      ) : null}
      {meta ? (
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
          }}
        >
          {meta}
        </Text>
      ) : null}
      {children ? <View className="flex-row flex-wrap gap-stack">{children}</View> : null}
    </View>
  );
}

function kindOf(request: BoardRequest) {
  // A kind this version doesn't know still shows, as a plain post.
  return request.kind === "ministry" ? kinds.ministries : request.kind === "need" ? kinds.needs : null;
}

function Board({ churchId }: { churchId: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { board, problem, reload, patch } = useChurchBoard(churchId);
  const [tab, setTab] = useState<Tab>("waiting");
  // The member the church is about to remove; removing can't be undone, so it is asked once.
  const [removing, setRemoving] = useState<string | null>(null);

  if (!board) {
    return (
      <View className="flex-1 bg-background" style={{ padding: 20 }}>
        <View style={readable} className="gap-item">
          {problem === "closed" ? (
            <Note tone="plain">
              This page is for the church and the moderators it chose. Ask the church to make you a
              moderator to help here.
            </Note>
          ) : problem === "failed" ? (
            <>
              <Note tone="plain">
                We couldn't load the church board. Check your connection and try again.
              </Note>
              <Action label="Try again" onPress={() => void reload()} />
            </>
          ) : (
            <View className="gap-item" accessibilityLabel="Loading">
              <View className="h-[36px] w-2/3 rounded-control bg-muted" />
              <View className="h-[52px] rounded-control bg-muted" />
              <View className="h-[160px] rounded-control bg-muted" />
              <View className="h-[160px] rounded-control bg-muted" />
            </View>
          )}
        </View>
      </View>
    );
  }

  const owner = board.role === "owner";

  /** Shows the answer at once; puts the board back as the server has it when the answer didn't land. */
  function answer(change: (b: ChurchBoard) => ChurchBoard, send: () => Promise<unknown>, done: string) {
    patch(change);
    send()
      .then(() => toast.show({ message: done }))
      .catch(() => {
        toast.show({ message: "That didn't go through. Try again." });
        void reload();
      });
  }

  function decidePost(request: BoardRequest, decision: "approve" | "decline" | "remove", trust = false) {
    answer(
      (b) => ({
        ...b,
        waiting: b.waiting.filter((r) => r.linkId !== request.linkId),
        listed:
          decision === "approve"
            ? [request, ...b.listed]
            : b.listed.filter((r) => r.linkId !== request.linkId),
      }),
      () =>
        decideBoardPost({ linkId: request.linkId, decision, ...(trust ? { trust: true } : {}) }).then(
          // "Always allow" also adds a member, so the list is read again.
          () => (trust ? reload() : undefined),
        ),
      decision === "approve"
        ? trust
          ? `${request.poster} can now post without waiting`
          : "Listed on your board"
        : decision === "decline"
          ? "Request declined"
          : "Taken off the board",
    );
  }

  function decidePrayer(prayer: BoardPrayer, action: "approve" | "decline") {
    answer(
      (b) => ({ ...b, prayers: b.prayers.filter((p) => p.id !== prayer.id) }),
      () => moderateChurchPrayer({ id: prayer.id, action }),
      action === "approve" ? "Prayer is on the wall" : "Prayer declined",
    );
  }

  function decideJoin(join: JoinRequest, decision: "approve" | "decline") {
    answer(
      (b) => ({ ...b, requests: b.requests.filter((r) => r.id !== join.id) }),
      () =>
        decideJoinRequest({ churchId, requestId: join.id, decision }).then(() =>
          decision === "approve" ? reload() : undefined,
        ),
      decision === "approve" ? `${join.name} is now a member` : "Request declined",
    );
  }

  function setRole(member: BoardMember, role: "member" | "moderator") {
    answer(
      (b) => ({ ...b, members: b.members.map((m) => (m.id === member.id ? { ...m, role } : m)) }),
      () => setChurchMemberRole({ churchId, memberId: member.id, role }),
      role === "moderator" ? `${member.name} is now a moderator` : `${member.name} is a member again`,
    );
  }

  function remove(member: BoardMember) {
    setRemoving(null);
    answer(
      (b) => ({ ...b, members: b.members.filter((m) => m.id !== member.id) }),
      () => removeChurchMember({ churchId, memberId: member.id }),
      `${member.name} was removed`,
    );
  }

  const waiting = waitingCount(board);
  const parts: Part[] =
    tab === "waiting"
      ? [
          {
            key: "requests",
            title: "Posts waiting",
            empty: "No one is waiting right now.",
            data: board.waiting.map((request) => ({ is: "request", request })),
          },
          {
            key: "prayers",
            title: "Prayer requests",
            empty: "No prayer requests are waiting right now.",
            data: board.prayers.map((prayer) => ({ is: "prayer", prayer })),
          },
          {
            key: "listed",
            title: "Already on your board",
            empty: "Nothing is listed at your church yet.",
            data: board.listed.map((request) => ({ is: "listed", request })),
          },
        ]
      : [
          {
            key: "joins",
            title: "Asked to join your church",
            empty: "No one is waiting to join right now.",
            data: board.requests.map((join) => ({ is: "join", join })),
          },
          {
            key: "members",
            title: "Who can post",
            empty: "No one yet. Use “Always allow this person” on a request to add them.",
            help: owner
              ? "Posts from these people go straight onto your board. Moderators you pick here help you approve posts, prayers, free items and join requests, and can post your events."
              : "Posts from these people go straight onto the board. The church chooses its moderators.",
            data: board.members.map((member) => ({ is: "member", member })),
          },
        ];

  return (
    <SectionList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      sections={parts}
      keyExtractor={(row) =>
        row.is === "request" || row.is === "listed"
          ? `${row.is}-${row.request.linkId}`
          : row.is === "prayer"
            ? `prayer-${row.prayer.id}`
            : row.is === "join"
              ? `join-${row.join.id}`
              : `member-${row.member.id}`
      }
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      ListHeaderComponent={
        <View className="gap-item">
          <Heading>Church board</Heading>
          <Note>
            {owner ? board.churchName : `${board.churchName} · You are a moderator here`}
          </Note>
          <View accessibilityRole="tablist" className="flex-row gap-stack">
            {(["waiting", "people"] as const).map((key) => {
              const label =
                key === "waiting"
                  ? waiting > 0
                    ? `Waiting for you (${waiting})`
                    : "Waiting for you"
                  : "Who can post";
              const on = tab === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setTab(key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={label}
                  className={
                    on
                      ? "min-h-[48px] flex-1 items-center justify-center rounded-control bg-primary px-stack active:opacity-80"
                      : "min-h-[48px] flex-1 items-center justify-center rounded-control bg-secondary px-stack active:opacity-80"
                  }
                >
                  <Text
                    style={{
                      fontFamily: fonts.bodyBold,
                      fontSize: 16,
                      lineHeight: 21,
                      textAlign: "center",
                      color: on ? colors.primaryForeground : colors.foreground,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View className="gap-stack" style={{ paddingTop: 28, paddingBottom: 12 }}>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 28,
              color: colors.foreground,
            }}
          >
            {section.title}
          </Text>
          {section.help ? <Note>{section.help}</Note> : null}
        </View>
      )}
      renderSectionFooter={({ section }) =>
        section.data.length === 0 ? <Note>{section.empty}</Note> : null
      }
      renderItem={({ item: row }) => {
        if (row.is === "request") {
          const { request } = row;
          const kind = kindOf(request);
          return (
            <Card
              label={kind?.one ?? "Post"}
              tone={kind?.tone}
              title={request.title}
              body={request.body}
              meta={`${request.poster} · ${request.place || "No town"}`}
            >
              <Answer label="Approve" kind="primary" onPress={() => decidePost(request, "approve")} />
              <Answer label="Decline" onPress={() => decidePost(request, "decline")} />
              <Answer
                wide
                label="Always allow this person"
                onPress={() => decidePost(request, "approve", true)}
              />
            </Card>
          );
        }
        if (row.is === "prayer") {
          const { prayer } = row;
          return (
            <Card
              label={kinds.prayers.one}
              tone={kinds.prayers.tone}
              title={prayer.title}
              body={prayer.body}
              meta={`${prayer.author ?? "Posted without a name"}${prayer.place ? ` · ${prayer.place}` : ""}`}
            >
              <Answer label="Approve" kind="primary" onPress={() => decidePrayer(prayer, "approve")} />
              <Answer label="Decline" onPress={() => decidePrayer(prayer, "decline")} />
            </Card>
          );
        }
        if (row.is === "listed") {
          const { request } = row;
          const kind = kindOf(request);
          return (
            <Card
              label={`${kind?.one ?? "Post"} · ${request.poster}`}
              tone={kind?.tone}
              title={request.title}
            >
              <Answer wide label="Take off the board" onPress={() => decidePost(request, "remove")} />
            </Card>
          );
        }
        if (row.is === "join") {
          const { join } = row;
          return (
            <Card title={join.name} meta={`Asked ${when(join.askedAt).toLowerCase()}`}>
              <Answer label="Accept" kind="primary" onPress={() => decideJoin(join, "approve")} />
              <Answer label="Decline" onPress={() => decideJoin(join, "decline")} />
            </Card>
          );
        }
        const { member } = row;
        const moderator = member.role === "moderator";
        return (
          <Card
            label={moderator ? "Moderator" : undefined}
            title={member.name}
            meta={`Member since ${new Date(member.since).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`}
          >
            {!owner ? null : removing === member.id ? (
              <>
                <View style={{ width: "100%" }}>
                  <Note tone="plain">{`Remove ${member.name} from your church? Their later posts will wait for approval again.`}</Note>
                </View>
                <Answer label="Yes, remove" kind="danger" onPress={() => remove(member)} />
                <Answer label="Keep" onPress={() => setRemoving(null)} />
              </>
            ) : (
              <>
                <Answer
                  label={moderator ? "Remove moderator" : "Make moderator"}
                  kind={moderator ? "quiet" : "primary"}
                  onPress={() => setRole(member, moderator ? "member" : "moderator")}
                />
                <Answer label="Remove" kind="danger" onPress={() => setRemoving(member.id)} />
              </>
            )}
          </Card>
        );
      }}
    />
  );
}

export default function ChurchBoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <Board churchId={id} />}</AuthGate>;
}
