import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Text, View } from "react-native";

import { Action, Note, TextLink } from "@/components/Form";
import { churchMediaFull } from "@/lib/church-media";
import { fonts } from "@/lib/kinds";
import { churchMediaLimits } from "@/lib/limits";
import {
  canPickPhoto,
  pickPhoto,
  pickVideo,
  type PickedPhoto,
  type PickedVideo,
} from "@/lib/photo";
import { symbolProps } from "@/lib/symbols";
import { radius, useThemeColors } from "@/lib/theme";

/** A photo or video chosen for a church's page before the church exists; sent once it does. */
export type ChosenUpload =
  | { key: string; video: false; photo: PickedPhoto }
  | { key: string; video: true; file: PickedVideo };

const TILE = { width: 150, height: 100 } as const;

/** The photos and videos a church chooses while registering; they show above its name. */
export function ChurchUploads({
  chosen,
  onChange,
  locked,
}: {
  chosen: ChosenUpload[];
  onChange: (next: ChosenUpload[]) => void;
  /** True while the church is being registered, so nothing changes under the upload. */
  locked: boolean;
}) {
  const colors = useThemeColors();
  const [busy, setBusy] = useState<"" | "photo" | "video">("");
  const [error, setError] = useState("");

  async function add(what: "photo" | "video") {
    setError("");
    setBusy(what);
    try {
      const key = `${Date.now()}-${chosen.length}`;
      if (what === "photo") {
        const photo = await pickPhoto();
        if (photo) onChange([...chosen, { key, video: false, photo }]);
      } else {
        const file = await pickVideo();
        if (file) onChange([...chosen, { key, video: true, file }]);
      }
    } catch (problem) {
      const reason = problem instanceof Error ? problem.message : "";
      setError(
        reason === "too-large"
          ? what === "video"
            ? "That video is larger than 50 MB. Choose a shorter one."
            : "That photo is too large to send. Try another one."
          : reason === "unsupported"
            ? "That kind of video can't be added. Choose an MP4 or MOV."
            : `We couldn't open that ${what}. Try another one.`,
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <View className="gap-item">
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}
      >
        Photos and videos (optional)
      </Text>
      <Note>
        {`These show first, at the top of your church's page, above its name. Add up to ${churchMediaLimits.items} (${churchMediaLimits.videos} videos at most, 50 MB each). You can change them later.`}
      </Note>
      {chosen.length > 0 ? (
        <View className="flex-row flex-wrap gap-item">
          {chosen.map((item, index) => {
            const what = item.video ? "video" : "photo";
            return (
              <View key={item.key} style={{ width: TILE.width }}>
                {item.video ? (
                  <View
                    accessibilityRole="image"
                    accessibilityLabel={`Video ${index + 1} of ${chosen.length}`}
                    className="items-center justify-center gap-stack bg-card"
                    style={{
                      ...TILE,
                      borderRadius: radius.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <SymbolView
                      {...symbolProps("video")}
                      size={36}
                      tintColor={colors.primary}
                      style={{ width: 36, height: 36 }}
                    />
                    <Text
                      style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.foreground }}
                    >
                      Video
                    </Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: item.photo.uri }}
                    contentFit="cover"
                    accessibilityLabel={`Photo ${index + 1} of ${chosen.length}`}
                    className="bg-muted"
                    style={{ ...TILE, borderRadius: radius.card }}
                  />
                )}
                {locked ? null : (
                  <TextLink
                    label={`Remove ${what} ${index + 1}`}
                    onPress={() => onChange(chosen.filter((c) => c.key !== item.key))}
                  />
                )}
              </View>
            );
          })}
        </View>
      ) : null}
      {error ? <Note tone="error">{error}</Note> : null}
      {!canPickPhoto ? (
        <Note>Choosing from your library needs the newest version of the app.</Note>
      ) : (
        <View className="flex-row gap-item">
          <View className="flex-1">
            <Action
              label="Add photo"
              kind="outline"
              busy={busy === "photo"}
              disabled={locked || busy !== "" || churchMediaFull(chosen, "photo")}
              onPress={() => void add("photo")}
            />
          </View>
          <View className="flex-1">
            <Action
              label="Add video"
              kind="outline"
              busy={busy === "video"}
              disabled={locked || busy !== "" || churchMediaFull(chosen, "video")}
              onPress={() => void add("video")}
            />
          </View>
        </View>
      )}
    </View>
  );
}
