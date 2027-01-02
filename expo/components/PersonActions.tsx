import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, Share, Text, View } from "react-native";

import { Action, Note, TextLink } from "@/components/Form";
import { KindIcon } from "@/components/KindIcon";
import { useToast } from "@/components/ui/Toast";
import { setAmen, setFollow, setFriend } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { counted } from "@/lib/counts";
import { fonts } from "@/lib/kinds";
import { useTies, type Ties } from "@/lib/people";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export function Choice({
  label,
  hint,
  on = false,
  icon,
  onPress,
}: {
  label: string;
  /** Read out after the label, when the label alone does not say what a tap does. */
  hint?: string;
  on?: boolean;
  icon: (color: string) => ReactNode;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const tint = on ? colors.primary : colors.foreground;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      accessibilityState={{ selected: on }}
      className={
        on
          ? "min-h-[56px] flex-row items-center justify-center gap-stack rounded-control bg-primary/15 px-item py-stack active:opacity-80"
          : "min-h-[56px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-item py-stack active:opacity-80"
      }
      style={{ flexBasis: "47%", flexGrow: 1 }}
    >
      {icon(tint)}
      {/* One line always: the word and its count never split. */}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 15,
          lineHeight: 20,
          color: tint,
          flexShrink: 1,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const symbol = (name: SFSymbol, android?: AndroidSymbol) =>
  function Icon(color: string) {
    return (
      <SymbolView
        {...symbolProps(name, { android })}
        size={22}
        tintColor={color}
        style={{ width: 22, height: 22 }}
      />
    );
  };

const friendWords: Partial<Record<Ties["friend"], { label: string; hint?: string }>> = {
  none: { label: "Add friend" },
  requested: { label: "Request sent", hint: "Tap to cancel your friend request" },
  incoming: { label: "Accept friend", hint: "They asked to be your friend" },
  friends: { label: "Friends", hint: "Opens your friends" },
};

/**
 * Contact, Amen, Follow, Add friend and Share for one person. `id` is one of their ministry
 * posts, which is how the app names a person.
 */
export function PersonActions({
  id,
  name,
  shareText,
}: {
  id: string;
  name: string;
  shareText: string;
}) {
  const toast = useToast();
  const { ties, failed, signedIn, reload, act } = useTies(id);
  const here = `/minister/${id}`;

  async function share() {
    try {
      await Share.share({ message: shareText });
    } catch {
      toast.show({ message: "Sharing isn't available on this device" });
    }
  }

  const refused = () =>
    toast.show({ message: "That didn't go through. Check your connection and try again." });

  /** A visitor signs in first and comes straight back to this person. */
  function member(run: (now: Ties) => Promise<unknown>) {
    if (!signedIn) return goSignIn(here);
    if (ties) void run(ties);
  }

  const amen = (now: Ties) =>
    act({ amened: !now.amened, amens: Math.max(0, now.amens + (now.amened ? -1 : 1)) }, () =>
      setAmen({ id, on: !now.amened }),
    ).then((ok) => {
      if (!ok) refused();
    });

  const follow = (now: Ties) =>
    act({ following: !now.following }, () => setFollow({ id, on: !now.following })).then((ok) => {
      if (!ok) return refused();
      toast.show({
        message: now.following ? `You stopped following ${name}` : `You're following ${name}`,
      });
    });

  async function friend(now: Ties) {
    if (now.friend === "friends") return router.push("/friends");
    if (now.friend === "requested") {
      const ok = await act({ friend: "none" }, () => setFriend({ id, want: false }));
      if (!ok) return refused();
      return toast.show({
        message: "Friend request cancelled",
        action: {
          label: "Undo",
          onPress: () =>
            void act({ friend: "requested" }, () => setFriend({ id, want: true })).then((again) => {
              if (!again) refused();
            }),
        },
      });
    }
    const accepting = now.friend === "incoming";
    const ok = await act({ friend: accepting ? "friends" : "requested" }, () =>
      setFriend({ id, want: true }),
    );
    if (!ok) return refused();
    toast.show({
      message: accepting ? `You and ${name} are friends` : `Friend request sent to ${name}`,
    });
  }

  if (failed) {
    return (
      <View className="items-start gap-stack">
        <Note tone="plain">
          We couldn't load the buttons for this person. Check your connection and try again.
        </Note>
        <TextLink label="Try again" onPress={() => void reload()} />
      </View>
    );
  }
  if (!ties) {
    return (
      <View className="gap-stack" accessibilityLabel="Loading">
        <View className="h-[56px] rounded-control bg-muted" />
        <View className="flex-row gap-stack">
          <View className="h-[56px] flex-1 rounded-control bg-muted" />
          <View className="h-[56px] flex-1 rounded-control bg-muted" />
        </View>
      </View>
    );
  }
  if (ties.self) {
    return (
      <View className="gap-stack">
        <Note>
          {`This is how neighbors see you. ${ties.amens === 1 ? "1 Amen" : `${ties.amens} Amens`} so far.`}
        </Note>
        <View className="flex-row">
          <Choice label="Share" icon={symbol("square.and.arrow.up")} onPress={() => void share()} />
        </View>
      </View>
    );
  }

  const words = friendWords[ties.friend] ?? { label: "Add friend" };
  return (
    <View className="gap-stack">
      <Action
        label={`Contact ${name}`}
        onPress={() => router.push({ pathname: "/contact/[id]", params: { id } })}
      />
      <View className="flex-row flex-wrap gap-stack">
        <Choice
          label={counted("Amen", ties.amens)}
          hint={ties.amened ? "You said Amen. Tap to take it back" : undefined}
          on={ties.amened}
          icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
          onPress={() => member(amen)}
        />
        <Choice
          label={ties.following ? "Following" : "Follow"}
          hint={ties.following ? "Tap to stop following" : undefined}
          on={ties.following}
          icon={symbol(ties.following ? "bell.badge" : "bell")}
          onPress={() => member(follow)}
        />
        <Choice
          label={words.label}
          hint={words.hint}
          on={ties.friend === "friends" || ties.friend === "requested"}
          icon={symbol(ties.friend === "friends" ? "person.2" : "person.badge.plus")}
          onPress={() => member(friend)}
        />
        <Choice label="Share" icon={symbol("square.and.arrow.up")} onPress={() => void share()} />
      </View>
    </View>
  );
}
