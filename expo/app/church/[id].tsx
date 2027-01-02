import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Linking, Pressable, SectionList, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchMedia } from "@/components/ChurchMedia";
import { ChurchFreeShelf, ChurchMembers } from "@/components/ChurchShelves";
import { Action, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { useToast } from "@/components/ui/Toast";
import {
  closeFreeItem,
  decideFreeItem,
  leaveChurch,
  moderateChurchPrayer,
  requestToJoinChurch,
  updateChurchSections,
} from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import {
  patchChurch,
  useChurch,
  type BoardPost,
  type ChurchProfile,
  type FreeItem,
} from "@/lib/church";
import { useChurchWall, type WallPrayer } from "@/lib/church-board";
import { fonts, kinds } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { FreePhoto } from "@/components/FreeShelf";

function Fact({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const colors = useThemeColors();
  const body = (
    <View className="min-h-[44px] justify-center py-stack">
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 13,
          lineHeight: 18,
          color: colors.mutedForeground,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 17,
          lineHeight: 22,
          color: onPress ? colors.primary : colors.foreground,
        }}
      >
        {value}
      </Text>
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      className="active:opacity-70"
    >
      {body}
    </Pressable>
  ) : (
    body
  );
}

/** Where you stand with the church, and the one thing you can do about it. */
function Joining({
  profile,
  uid,
  onChanged,
}: {
  profile: ChurchProfile;
  uid: string | undefined;
  /** What a member may see changes with where they stand, so the page reads again. */
  onChanged: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { church, membership } = profile;

  async function ask() {
    if (!uid) return goSignIn(`/church/${church.id}`);
    setBusy(true);
    try {
      const answer = await requestToJoinChurch({ churchId: church.id });
      patchChurch(church.id, uid, (p) => ({ ...p, membership: answer.membership }));
      if (answer.membership === "pending") toast.show({ message: "Request sent" });
      onChanged();
    } catch {
      toast.show({ message: "We couldn't send your request. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    const before = membership;
    setLeaving(false);
    patchChurch(church.id, uid, (p) => ({ ...p, membership: "none" }));
    try {
      await leaveChurch({ churchId: church.id });
      toast.show({ message: before === "pending" ? "Request cancelled" : "You left this church" });
      onChanged();
    } catch {
      patchChurch(church.id, uid, (p) => ({ ...p, membership: before }));
      toast.show({ message: "That didn't go through. Try again." });
    }
  }

  if (membership === "owner") return <Note>You manage this church.</Note>;
  if (membership === "pending") {
    return (
      <View>
        <Note tone="plain">Request sent. {church.name} will answer soon.</Note>
        <TextLink label="Cancel request" onPress={() => void leave()} />
      </View>
    );
  }
  if (membership === "member") {
    return (
      <View>
        <Note tone="plain">You are a member of this church.</Note>
        {leaving ? (
          <View className="flex-row flex-wrap gap-item">
            <TextLink label="Yes, leave" onPress={() => void leave()} />
            <TextLink label="Stay" onPress={() => setLeaving(false)} />
          </View>
        ) : (
          <TextLink label="Leave this church" onPress={() => setLeaving(true)} />
        )}
      </View>
    );
  }
  return <Action label="Request to join" onPress={() => void ask()} busy={busy} />;
}

/** The title of a part of the page; the church itself also gets the switch that opens it to everyone. */
function PartTitle({
  title,
  open,
  owner,
  onChange,
  onAdd,
  addLabel,
}: {
  title: string;
  open: boolean;
  owner: boolean;
  onChange: (open: boolean) => void;
  /** Puts the gold plus beside the title. */
  onAdd?: () => void;
  addLabel?: string;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack bg-background pb-stack pt-group">
      <View className="flex-row items-center gap-item">
        <Text
          className="flex-1"
          accessibilityRole="header"
          style={{
            fontFamily: fonts.display,
            fontSize: 24,
            lineHeight: 30,
            color: colors.foreground,
          }}
        >
          {title}
        </Text>
        {onAdd ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={addLabel}
            onPress={onAdd}
            className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
          >
            <SymbolView
              {...symbolProps("plus")}
              size={24}
              tintColor={colors.primaryForeground}
              style={{ width: 24, height: 24 }}
            />
          </Pressable>
        ) : null}
      </View>
      {owner ? (
        <View className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-inset py-stack">
          <View className="flex-1">
            <Note tone="plain">Open to everyone</Note>
            <Note>{open ? "Anyone can see this." : "Only your members can see this."}</Note>
          </View>
          <Switch
            accessibilityLabel={`${title} open to everyone`}
            value={open}
            onValueChange={onChange}
            trackColor={{ true: colors.primary }}
          />
        </View>
      ) : open ? null : (
        <Note>For members of this church.</Note>
      )}
    </View>
  );
}

function BoardRow({ post }: { post: BoardPost }) {
  const colors = useThemeColors();
  // A kind this version doesn't know still shows; it just has no page to open.
  const kind = post.kind === "ministry" ? "ministries" : post.kind === "need" ? "needs" : null;
  const body = (
    <View className="min-h-[72px] flex-row items-center gap-item rounded-control bg-card p-inset">
      <KindBadge kind={kind ?? "ministries"} iconId={post.wayId} size={48} />
      <View className="flex-1">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 13,
            lineHeight: 18,
            color: kinds[kind ?? "ministries"].tone,
          }}
        >
          {kind ? kinds[kind].one : "Post"}
        </Text>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 18,
            lineHeight: 24,
            color: colors.foreground,
          }}
        >
          {post.title}
        </Text>
        {post.author ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
            }}
          >
            {post.author}
          </Text>
        ) : null}
      </View>
    </View>
  );
  if (!kind) return body;
  return (
    <Pressable
      onPress={() => router.push(`/post/${kind}/${post.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${kinds[kind].one}: ${post.title}`}
      className="active:opacity-80"
    >
      {body}
    </Pressable>
  );
}

function FreeRow({
  item,
  owner,
  onClose,
  onDecide,
  waiting = false,
}: {
  item: FreeItem;
  owner: boolean;
  onClose: (item: FreeItem) => void;
  /** Given for an item that waits for the church's approval, when the caller is the church. */
  onDecide?: (item: FreeItem, decision: "approve" | "decline") => void;
  waiting?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack rounded-control bg-card p-inset">
      {item.photoUrl ? (
        <FreePhoto url={item.photoUrl} label={`Photo of ${item.title}`} height={200} />
      ) : null}
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 18,
          lineHeight: 24,
          color: colors.foreground,
        }}
      >
        {item.title}
      </Text>
      {item.description ? (
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.foreground }}
        >
          {item.description}
        </Text>
      ) : null}
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 15,
          lineHeight: 20,
          color: colors.mutedForeground,
        }}
      >
        {item.mine ? "Offered by you" : item.anonymous ? "Offered anonymously" : item.giver ? `Offered by ${item.giver}` : "Offered here"}
      </Text>
      {waiting && !onDecide ? (
        <Text
          style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.primary }}
        >
          Waiting for the church's approval
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-x-group">
        {waiting && onDecide ? (
          <>
            <TextLink label="Approve" onPress={() => onDecide(item, "approve")} />
            <TextLink label="Decline" onPress={() => onDecide(item, "decline")} />
          </>
        ) : waiting ? (
          <TextLink label="Withdraw" onPress={() => onClose(item)} />
        ) : item.mine ? (
          <TextLink label="Mark as taken" onPress={() => onClose(item)} />
        ) : (
          <>
            {owner ? <TextLink label="Remove" onPress={() => onClose(item)} /> : null}
            <TextLink label="Report" onPress={() => router.push(`/report/free/${item.id}`)} />
            <TextLink label="Block member" onPress={() => router.push(`/block/free/${item.id}`)} />
          </>
        )}
      </View>
    </View>
  );
}

type Row =
  | { part: "board"; post: BoardPost }
  | { part: "free"; item: FreeItem }
  | { part: "wall"; prayer: WallPrayer };

/** A prayer on the church's wall; the church and its moderators can hide or remove it. */
function PrayerRow({
  prayer,
  onModerate,
}: {
  prayer: WallPrayer;
  onModerate?: (prayer: WallPrayer, action: "hide" | "remove") => void;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack rounded-control bg-card p-inset">
      <Pressable
        onPress={() => router.push(`/post/prayers/${prayer.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${kinds.prayers.one}: ${prayer.title}`}
        className="min-h-[44px] gap-stack active:opacity-80"
      >
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 18,
            lineHeight: 24,
            color: colors.foreground,
          }}
        >
          {prayer.title}
        </Text>
        <Text
          numberOfLines={3}
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.foreground }}
        >
          {prayer.body}
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
          }}
        >
          {prayer.mine ? "Posted by you" : (prayer.author ?? "Posted without a name")}
        </Text>
      </Pressable>
      {onModerate ? (
        <View className="flex-row flex-wrap gap-x-group">
          <TextLink label="Hide" onPress={() => onModerate(prayer, "hide")} />
          <TextLink label="Remove" onPress={() => onModerate(prayer, "remove")} />
        </View>
      ) : null}
    </View>
  );
}

export default function ChurchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { profile, problem, reload, uid } = useChurch(id);
  const { wall, failed: wallFailed, reload: reloadWall, drop: dropPrayer } = useChurchWall(id);

  if (!profile) {
    return (
      <View className="flex-1 bg-background" style={{ padding: 20 }}>
        <View style={readable} className="gap-item">
          {problem === "missing" ? (
            <Note tone="plain">This church is no longer listed.</Note>
          ) : problem === "failed" ? (
            <>
              <Note tone="plain">
                We couldn't load this church. Check your connection and try again.
              </Note>
              <Action label="Try again" onPress={() => void reload()} />
            </>
          ) : (
            <View className="gap-item" accessibilityLabel="Loading">
              <View className="h-[220px] rounded-card bg-muted" />
              <View className="h-[36px] w-2/3 rounded-control bg-muted" />
              <View className="h-[72px] rounded-control bg-muted" />
              <View className="h-[56px] rounded-control bg-muted" />
            </View>
          )}
        </View>
      </View>
    );
  }

  const { church, board, free, membership } = profile;
  const owner = membership === "owner";
  const manage = profile.manage;

  function moderate(prayer: WallPrayer, action: "hide" | "remove") {
    dropPrayer(prayer.id);
    moderateChurchPrayer({ id: prayer.id, action })
      .then(() => toast.show({ message: action === "hide" ? "Prayer hidden" : "Prayer removed" }))
      .catch(() => {
        toast.show({ message: "That didn't go through. Try again." });
        void reloadWall();
      });
  }

  async function setOpen(part: "board" | "free", open: boolean) {
    patchChurch(church.id, uid, (p) => ({ ...p, [part]: { ...p[part], open } }));
    try {
      await updateChurchSections(
        part === "board"
          ? { churchId: church.id, boardPublic: open }
          : { churchId: church.id, freePublic: open },
      );
    } catch {
      patchChurch(church.id, uid, (p) => ({ ...p, [part]: { ...p[part], open: !open } }));
      toast.show({ message: "We couldn't save that. Try again." });
    }
  }

  function close(item: FreeItem) {
    const without = (p: ChurchProfile) => ({
      ...p,
      free: {
        ...p.free,
        items: p.free.items.filter((i) => i.id !== item.id),
        waiting: p.free.waiting.filter((i) => i.id !== item.id),
      },
    });
    const waited = free.waiting.some((i) => i.id === item.id);
    patchChurch(church.id, uid, without);
    closeFreeItem({ id: item.id })
      .then(() =>
        toast.show({
          message: waited ? "Item withdrawn" : item.mine ? "Marked as taken" : "Item removed",
        }),
      )
      .catch(() => {
        toast.show({ message: "That didn't go through. Try again." });
        void reload();
      });
  }

  function decide(item: FreeItem, decision: "approve" | "decline") {
    patchChurch(church.id, uid, (p) => ({
      ...p,
      free: {
        ...p.free,
        items: decision === "approve" ? [item, ...p.free.items] : p.free.items,
        waiting: p.free.waiting.filter((i) => i.id !== item.id),
      },
    }));
    decideFreeItem({ id: item.id, decision })
      .then(() =>
        toast.show({ message: decision === "approve" ? "Item approved" : "Item declined" }),
      )
      .catch(() => {
        toast.show({ message: "That didn't go through. Try again." });
        void reload();
      });
  }

  const sections: { key: "wall" | "board" | "free"; data: Row[] }[] = [
    { key: "wall", data: (wall?.prayers ?? []).map((prayer) => ({ part: "wall", prayer })) },
    { key: "board", data: board.posts.map((post) => ({ part: "board", post })) },
    // Free items sit in a row of pictures under the title, not as rows of the list.
    { key: "free", data: [] },
  ];

  const header = (
    <View className="gap-item">
      <ChurchMedia media={profile.media} name={church.name} />
      <View className="flex-row items-center gap-item">
        <KindBadge kind="churches" iconId={church.iconId} size={56} />
        <Text
          className="flex-1"
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 13,
            lineHeight: 18,
            color: kinds.churches.tone,
          }}
        >
          Church
        </Text>
      </View>
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 28,
          lineHeight: 34,
          color: colors.foreground,
        }}
      >
        {church.name}
      </Text>
      {church.description ? (
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.foreground }}
        >
          {church.description}
        </Text>
      ) : null}
      <Joining profile={profile} uid={uid} onChanged={() => void reload()} />
      {manage ? (
        <Pressable
          onPress={() => router.push(`/church-board/${church.id}`)}
          accessibilityRole="button"
          accessibilityLabel={
            manage.waiting > 0 ? `Church board, ${manage.waiting} waiting` : "Church board"
          }
          className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-inset active:opacity-80"
        >
          <SymbolView
            {...symbolProps("list.bullet")}
            size={24}
            tintColor={colors.primary}
            style={{ width: 24, height: 24 }}
          />
          <Text
            className="flex-1"
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 17,
              lineHeight: 22,
              color: colors.foreground,
            }}
          >
            Church board
          </Text>
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 17,
              lineHeight: 22,
              color: manage.waiting > 0 ? colors.primary : colors.mutedForeground,
            }}
          >
            {manage.waiting > 0 ? `${manage.waiting} waiting` : "Up to date"}
          </Text>
          <SymbolView
            {...symbolProps("chevron.right")}
            size={18}
            tintColor={colors.mutedForeground}
            style={{ width: 18, height: 18 }}
          />
        </Pressable>
      ) : null}
      {owner ? (
        <View className="flex-row gap-item">
          <View className="flex-1">
            <Action
              label="Edit details"
              kind="quiet"
              onPress={() => router.push({ pathname: "/church-edit/[id]", params: { id: church.id } })}
            />
          </View>
          <View className="flex-1">
            <Action
              label="Photos & videos"
              kind="quiet"
              onPress={() => router.push({ pathname: "/church-media/[id]", params: { id: church.id } })}
            />
          </View>
        </View>
      ) : null}
      <View>
        {church.serviceTimes ? <Fact label="Services" value={church.serviceTimes} /> : null}
        {church.address || church.place ? (
          <Fact
            label="Address"
            value={church.address ?? church.place}
            onPress={() =>
              void Linking.openURL(
                `https://maps.apple.com/?q=${encodeURIComponent(church.address ?? `${church.name} ${church.place}`)}`,
              )
            }
          />
        ) : null}
        {church.phone ? (
          <Fact
            label="Phone"
            value={church.phone}
            onPress={() => void Linking.openURL(`tel:${church.phone}`)}
          />
        ) : null}
        {church.website ? (
          <Fact
            label="Website"
            value={church.website.replace(/^https?:\/\//, "")}
            onPress={() =>
              void Linking.openURL(
                /^https?:\/\//.test(church.website ?? "")
                  ? (church.website ?? "")
                  : `https://${church.website}`,
              )
            }
          />
        ) : null}
      </View>
      <ChurchMembers church={church} members={profile.members} onChanged={() => void reload()} />
    </View>
  );

  return (
    <SectionList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      sections={sections}
      keyExtractor={(row) =>
        row.part === "board"
          ? `${row.post.kind}-${row.post.id}`
          : row.part === "wall"
            ? `prayer-${row.prayer.id}`
            : row.item.id
      }
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
      renderSectionHeader={({ section }) =>
        section.key === "wall" ? (
          <PartTitle title="Prayer wall" open owner={false} onChange={() => undefined} />
        ) : section.key === "board" ? (
          <PartTitle
            title="Ministry Board"
            open={board.open}
            owner={owner}
            onChange={(open) => void setOpen("board", open)}
          />
        ) : (
          <PartTitle
            title="Free"
            open={free.open}
            owner={owner}
            onChange={(open) => void setOpen("free", open)}
            onAdd={free.canAdd ? () => router.push(`/free/${church.id}`) : undefined}
            addLabel="Post free item"
          />
        )
      }
      renderItem={({ item: row }) =>
        row.part === "wall" ? (
          <PrayerRow prayer={row.prayer} onModerate={wall?.canModerate ? moderate : undefined} />
        ) : row.part === "board" ? (
          <BoardRow post={row.post} />
        ) : (
          <FreeRow item={row.item} owner={owner || free.canApprove} onClose={close} />
        )
      }
      renderSectionFooter={({ section }) => {
        if (section.key === "wall") {
          return (
            <View className="gap-item" style={{ paddingTop: (wall?.prayers.length ?? 0) > 0 ? 12 : 0 }}>
              {!wall && wallFailed ? (
                <Note>We couldn't load the prayer wall. Pull the page back into view to try again.</Note>
              ) : !wall ? (
                <View className="h-[96px] rounded-control bg-muted" accessibilityLabel="Loading" />
              ) : wall.prayers.length === 0 ? (
                <Note>Prayers this church approves for its wall will appear here.</Note>
              ) : null}
              <Action
                label="Post a prayer here"
                kind="quiet"
                onPress={() => router.push(`/new/prayer?church=${church.id}`)}
              />
              <Note>The church approves each prayer before it appears on its wall.</Note>
            </View>
          );
        }
        if (section.key === "board") {
          if (!board.visible)
            return (
              <Note>
                Members of {church.name} can see its Ministry Board. Request to join to see it.
              </Note>
            );
          return board.posts.length === 0 ? (
            <Note>Ministries and needs this church lists will appear here.</Note>
          ) : null;
        }
        if (!free.visible)
          return (
            <Note>
              Members of {church.name} can see what it gives away. Request to join to see it.
            </Note>
          );
        return (
          <View className="gap-item">
            {free.items.length > 0 ? (
              <ChurchFreeShelf items={free.items} staff={owner || free.canApprove} onRemove={close} />
            ) : null}
            {free.items.length === 0 ? (
              <Note>
                Things given away at no cost, like clothes, furniture or food, will appear here.
              </Note>
            ) : null}
            {free.waiting.length > 0 ? (
              <View className="gap-item">
                <Text
                  accessibilityRole="header"
                  style={{
                    fontFamily: fonts.bodyBold,
                    fontSize: 18,
                    lineHeight: 24,
                    color: colors.foreground,
                  }}
                >
                  Waiting for approval
                </Text>
                {free.waiting.map((item) => (
                  <FreeRow
                    key={item.id}
                    item={item}
                    owner={owner}
                    onClose={close}
                    onDecide={free.canApprove ? decide : undefined}
                    waiting
                  />
                ))}
              </View>
            ) : null}
            {free.canAdd && !free.canApprove ? (
              <Note>The church approves each item before it appears here.</Note>
            ) : null}
          </View>
        );
      }}
    />
  );
}
