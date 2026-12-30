import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Share, Text, View, type TextInputInstance } from "react-native";

import { Comments } from "@/components/Comments";
import { Action, FormScreen, Note, TextLink } from "@/components/Form";
import { FreePhoto } from "@/components/FreeShelf";
import { KindIcon } from "@/components/KindIcon";
import { MinisterFace } from "@/components/MinisterShelf";
import { Choice, symbol } from "@/components/PersonActions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { addFreeComment, closeFreeItem, listFreeComments, removeFreeComment } from "@/lib/api.gen";
import {
  dropFree,
  SAMPLE_FREE_COMMENTS,
  sampleFreeItem,
  useFreeAmen,
  useFreeItems,
} from "@/lib/free";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { eventLimits } from "@/lib/limits";
import { useThemeColors } from "@/lib/theme";

/** A free item as the page shows it, whether it is a real one or a sample. */
type Shown = {
  id: string;
  sample: boolean;
  title: string;
  description: string;
  giver: string;
  place: string;
  mine: boolean;
  photoUrl: string | null;
  source?: number;
  giverPhotoUrl: string | null;
  church: { id: string; name: string } | null;
  amens: number;
  amened: boolean;
  comments: number;
};

/**
 * One free item, laid out like a post on the website: photo, who is giving it, what it is, then
 * Message, Amen, Comment and Share, the comments, and Report and Block last.
 */
function FreeItem({ item, onTaken }: { item: Shown; onTaken: () => void }) {
  const colors = useThemeColors();
  const toast = useToast();
  const home = useHome();
  const amen = useFreeAmen(item);
  const commentBox = useRef<TextInputInstance>(null);
  const [comments, setComments] = useState(item.comments);
  const [more, setMore] = useState(false);
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;
  const sampleOnly = (what: string) =>
    toast.show({ message: `This is a sample item. ${what} on real items.` });

  async function share() {
    try {
      await Share.share({
        message: [
          `Free on City Ministers: ${item.title}${item.place ? ` (${item.place})` : ""}.`,
          home.data?.siteUrl,
        ]
          .filter(Boolean)
          .join(" "),
      });
    } catch {
      toast.show({ message: "Sharing isn't available on this device" });
    }
  }

  return (
    <>
      <FreePhoto
        url={item.photoUrl}
        source={item.source}
        label={`Photo of ${item.title}`}
        height={item.photoUrl || item.source ? 260 : 140}
      />
      <View className="gap-stack">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 15,
            lineHeight: 20,
            letterSpacing: 1.5,
            color: colors.primary,
          }}
        >
          {`FREE${item.place ? ` · ${item.place.toUpperCase()}` : ""}`}
        </Text>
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
      </View>
      <View className="flex-row items-center gap-item">
        <MinisterFace url={item.giverPhotoUrl} size={52} />
        <View className="flex-1">
          <Text style={{ ...line, color: colors.mutedForeground }}>Offered by</Text>
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 19,
              lineHeight: 25,
              color: colors.foreground,
            }}
          >
            {item.mine ? "You" : item.giver}
          </Text>
        </View>
      </View>
      {item.description ? (
        <Text style={{ ...line, fontSize: 19, lineHeight: 28, color: colors.foreground }}>
          {item.description}
        </Text>
      ) : null}
      {item.sample ? (
        <Note>Sample item with made-up details, for trying out this page.</Note>
      ) : null}
      <View className="gap-stack">
        {item.mine ? (
          <Button className="min-h-[56px]" onPress={onTaken}>
            Mark as taken
          </Button>
        ) : (
          <Action
            label={`Message ${item.giver}`}
            onPress={() =>
              item.sample
                ? sampleOnly("Messages work")
                : router.push({ pathname: "/free-item/contact/[id]", params: { id: item.id } })
            }
          />
        )}
        <View className="flex-row flex-wrap gap-stack">
          <Choice
            label={amen.amens > 0 ? `Amen · ${amen.amens}` : "Amen"}
            hint={amen.amened ? "You said Amen. Tap to take it back" : undefined}
            on={amen.amened}
            icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
            onPress={amen.toggle}
          />
          <Choice
            label={comments > 0 ? `Comment · ${comments}` : "Comment"}
            icon={symbol("bubble.left")}
            onPress={() => commentBox.current?.focus()}
          />
          <Choice label="Share" icon={symbol("square.and.arrow.up")} onPress={() => void share()} />
        </View>
        <Note>Free means free. Nobody should ask you for money.</Note>
      </View>
      {item.church ? (
        <TextLink
          label={`See ${item.church.name}`}
          onPress={() => router.push({ pathname: "/church/[id]", params: { id: item.church!.id } })}
        />
      ) : null}
      <Comments
        inputRef={commentBox}
        onCount={setComments}
        of={{
          id: item.id,
          sample: item.sample,
          noun: "item",
          path: `/free-item/${item.id}`,
          reportKind: "freeComment",
          samples: SAMPLE_FREE_COMMENTS,
          max: eventLimits.comment.max,
          list: (id) => listFreeComments({ id }).then((r) => r.comments),
          add: (id, body) => addFreeComment({ id, body }),
          remove: (id) => removeFreeComment({ id }),
        }}
      />
      {item.mine ? null : more ? (
        <View className="flex-row flex-wrap gap-x-group">
          <TextLink
            label="Report this item"
            onPress={() =>
              item.sample ? sampleOnly("Reporting works") : router.push(`/report/free/${item.id}`)
            }
          />
          <TextLink
            label="Block this member"
            onPress={() =>
              item.sample ? sampleOnly("Blocking works") : router.push(`/block/free/${item.id}`)
            }
          />
        </View>
      ) : (
        <TextLink label="More options" onPress={() => setMore(true)} />
      )}
    </>
  );
}

export default function FreeItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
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

  const view: Shown | undefined = sample
    ? {
        ...sample,
        sample: true,
        mine: false,
        photoUrl: null,
        giverPhotoUrl: null,
        church: null,
        amened: false,
        comments: SAMPLE_FREE_COMMENTS.length,
      }
    : item
      ? { ...item, sample: false, giver: item.giver?.trim() || "a member" }
      : undefined;

  return (
    <FormScreen>
      {view ? (
        <FreeItem item={view} onTaken={() => void taken()} />
      ) : free.status === "loading" ? (
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[260px] rounded-card bg-muted" />
          <View className="h-[28px] w-2/3 rounded-control bg-muted" />
          <View className="h-[16px] w-full rounded-control bg-muted" />
        </View>
      ) : (
        <View className="items-start gap-item">
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 17,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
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
    </FormScreen>
  );
}
