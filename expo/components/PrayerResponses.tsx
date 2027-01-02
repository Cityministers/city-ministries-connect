import { router } from "expo-router";
import { useRef, useState } from "react";
import { Share, View, type TextInputInstance } from "react-native";

import { Comments } from "@/components/Comments";
import { Action, TextLink } from "@/components/Form";
import { KindIcon } from "@/components/KindIcon";
import { Choice, symbol } from "@/components/PersonActions";
import { useToast } from "@/components/ui/Toast";
import { addPrayerComment, listPrayerComments, removePrayerComment } from "@/lib/api.gen";
import { counted } from "@/lib/counts";
import { useHome } from "@/lib/home";
import type { Post } from "@/lib/kinds";
import { prayerLimits } from "@/lib/limits";
import { prayerMessagePath, usePraying } from "@/lib/prayers";

/**
 * How people answer a prayer, laid out like the website's prayer: Message first, then Praying,
 * Comment and Share, the comments, and Report and Block last.
 */
export function PrayerResponses({ prayer }: { prayer: Post }) {
  const toast = useToast();
  const home = useHome();
  const praying = usePraying(prayer);
  const commentBox = useRef<TextInputInstance>(null);
  const [comments, setComments] = useState(prayer.comments ?? 0);
  const [more, setMore] = useState(false);

  async function share() {
    try {
      await Share.share({
        message: [`Pray with me on City Ministers: ${prayer.title}.`, home.data?.siteUrl]
          .filter(Boolean)
          .join(" "),
      });
    } catch {
      toast.show({ message: "Sharing isn't available on this device" });
    }
  }

  return (
    <>
      <View className="gap-stack">
        {prayer.mine || prayer.anonymous ? null : (
          <Action label="Message" onPress={() => router.push(prayerMessagePath(prayer.id))} />
        )}
        <View className="flex-row flex-wrap gap-stack">
          {prayer.mine ? null : (
            <Choice
              label={counted("Praying", praying.praying)}
              hint={praying.prayed ? "You are praying for this. Tap to take it back" : undefined}
              on={praying.prayed}
              icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
              onPress={praying.toggle}
            />
          )}
          <Choice
            label={counted("Comment", comments)}
            icon={symbol("bubble.left")}
            onPress={() => commentBox.current?.focus()}
          />
          <Choice label="Share" icon={symbol("square.and.arrow.up")} onPress={() => void share()} />
        </View>
      </View>
      <Comments
        inputRef={commentBox}
        onCount={setComments}
        of={{
          id: prayer.id,
          sample: false,
          noun: "prayer",
          path: `/post/prayers/${prayer.id}`,
          reportKind: "prayerComment",
          samples: [],
          max: prayerLimits.comment.max,
          list: (id) => listPrayerComments({ id }).then((r) => r.comments),
          add: (id, body) => addPrayerComment({ id, body }),
          remove: (id) => removePrayerComment({ id }),
        }}
      />
      {prayer.mine ? null : more ? (
        <View className="flex-row flex-wrap gap-x-group">
          <TextLink
            label="Report this post"
            onPress={() =>
              router.push({ pathname: "/report/[kind]/[id]", params: { kind: "prayers", id: prayer.id } })
            }
          />
          <TextLink
            label="Block this member"
            onPress={() =>
              router.push({ pathname: "/block/[kind]/[id]", params: { kind: "prayers", id: prayer.id } })
            }
          />
        </View>
      ) : (
        <TextLink label="More options" onPress={() => setMore(true)} />
      )}
    </>
  );
}
