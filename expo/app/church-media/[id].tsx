import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { VideoTile } from "@/components/VideoTile";
import { useToast } from "@/components/ui/Toast";
import {
  addChurchPhoto,
  ApiError,
  finishChurchVideo,
  getChurchEditing,
  removeChurchMedia,
  startChurchVideo,
  type GetChurchEditingOutput,
} from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { fonts } from "@/lib/kinds";
import { churchMediaLimits } from "@/lib/limits";
import { canPickPhoto, pickPhoto, pickVideo, sendFile } from "@/lib/photo";
import { radius, useThemeColors } from "@/lib/theme";
import { videoStills } from "@/lib/video-cover";

type Media = GetChurchEditingOutput["media"];

function full(media: Media, what: "photo" | "video") {
  if (media.length >= churchMediaLimits.items) return true;
  return what === "video" && media.filter((m) => m.video).length >= churchMediaLimits.videos;
}

/** The church adds and removes the photos and videos shown above its name. */
function MediaForm({ id }: { id: string }) {
  const colors = useThemeColors();
  const toast = useToast();
  const [media, setMedia] = useState<Media | null>(null);
  const [name, setName] = useState("");
  const [failed, setFailed] = useState<"" | "load" | "not-yours">("");
  const [busy, setBusy] = useState<"" | "photo" | "video">("");
  const [asking, setAsking] = useState("");
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed("");
    getChurchEditing({ id })
      .then((church) => {
        if (!live) return;
        setName(church.details.name);
        setMedia(church.media);
      })
      .catch((problem) => {
        if (live) setFailed(problem instanceof ApiError && problem.status === 403 ? "not-yours" : "load");
      });
    return () => {
      live = false;
    };
  }, [id, ticket]);

  const words = (problem: unknown, what: "photo" | "video") => {
    const reason = problem instanceof Error ? problem.message : "";
    // The safety check's own words: the photo or video may not be shown, or could not be checked.
    const said = serverWords(problem);
    if (/can't be posted|couldn't check/i.test(said)) return said;
    if (problem instanceof ApiError && problem.status === 503)
      return `We couldn't check this ${what} right now. Try again in a minute.`;
    if (problem instanceof ApiError && problem.status === 403)
      return "Only the church itself can change its photos and videos.";
    if (problem instanceof ApiError && problem.status === 400 && media && full(media, what))
      return "This page already has as many as it can hold.";
    if (reason === "too-large")
      return what === "video"
        ? "That video is larger than 50 MB. Choose a shorter one."
        : "That photo is too large to send. Try another one.";
    if (reason === "unsupported") return "That kind of video can't be added. Choose an MP4 or MOV.";
    if (reason === "unavailable")
      return "Choosing from your library needs the newest version of the app.";
    return `The ${what} wasn't added. Check your connection and try again.`;
  };

  async function add(what: "photo" | "video") {
    setError("");
    try {
      if (what === "photo") {
        const photo = await pickPhoto();
        if (!photo) return;
        setBusy("photo");
        const added = await addChurchPhoto({ id, photo: photo.base64 });
        setMedia((now) => [...(now ?? []), added]);
      } else {
        const video = await pickVideo();
        if (!video) return;
        setBusy("video");
        const frames = await videoStills(video.uri, video.seconds);
        const { uploadUrl, uploadId } = await startChurchVideo({ id, type: video.type });
        await sendFile(uploadUrl, video);
        const added = await finishChurchVideo({ id, uploadId, frames });
        setMedia((now) => [...(now ?? []), added]);
      }
    } catch (problem) {
      setError(words(problem, what));
    } finally {
      setBusy("");
    }
  }

  async function remove(mediaId: string) {
    const before = media ?? [];
    setAsking("");
    setMedia(before.filter((m) => m.id !== mediaId));
    try {
      await removeChurchMedia({ id, mediaId });
      toast.show({ message: "Removed from your church's page" });
    } catch {
      setMedia(before);
      toast.show({ message: "That wasn't removed. Try again." });
    }
  }

  if (failed)
    return (
      <FormScreen>
        <Heading>Photos and videos</Heading>
        <Note>
          {failed === "not-yours"
            ? "Only the church itself can change its photos and videos."
            : "We couldn't load the church's photos and videos. Check your connection and try again."}
        </Note>
        {failed === "load" ? (
          <Action label="Try again" onPress={() => setTicket((n) => n + 1)} />
        ) : null}
      </FormScreen>
    );
  if (!media)
    return (
      <FormScreen>
        <View className="gap-item" accessibilityLabel="Loading photos and videos">
          <View className="h-[36px] rounded-control bg-muted" />
          <View className="h-[200px] rounded-control bg-muted" />
        </View>
      </FormScreen>
    );
  return (
    <FormScreen>
      <Heading>Photos and videos</Heading>
      <Note>
        {`These show above ${name || "your church"}'s name. Add up to ${churchMediaLimits.items} photos and videos (${churchMediaLimits.videos} videos at most, 50 MB each).`}
      </Note>
      {media.map((item, index) => (
        <View key={item.id} className="gap-stack">
          {item.video ? (
            <VideoTile
              url={item.url}
              label={`video ${index + 1} of ${media.length}`}
              width={280}
              height={180}
            />
          ) : (
            <Image
              source={{ uri: item.url }}
              contentFit="cover"
              accessibilityLabel={`Photo ${index + 1} of ${media.length}`}
              className="bg-muted"
              style={{ width: 280, height: 180, borderRadius: radius.card }}
            />
          )}
          {asking === item.id ? (
            <View className="gap-stack rounded-control bg-card p-inset">
              <Note tone="plain">
                {`Delete this ${item.video ? "video" : "photo"} for good? This can't be undone.`}
              </Note>
              <View className="flex-row gap-item">
                <View className="flex-1">
                  <Action label="Delete" kind="danger" onPress={() => void remove(item.id)} />
                </View>
                <View className="flex-1">
                  <Action label="Keep it" kind="quiet" onPress={() => setAsking("")} />
                </View>
              </View>
            </View>
          ) : (
            <TextLink
              label={`Remove ${item.video ? "video" : "photo"} ${index + 1}`}
              onPress={() => setAsking(item.id)}
            />
          )}
        </View>
      ))}
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.foreground }}>
        {`${media.length} of ${churchMediaLimits.items} added`}
      </Text>
      {error ? <Note tone="error">{error}</Note> : null}
      {!canPickPhoto ? (
        <Note>Choosing from your library needs the newest version of the app.</Note>
      ) : (
        <>
          <Action
            label="Add photo"
            kind="quiet"
            busy={busy === "photo"}
            disabled={busy !== "" || full(media, "photo")}
            onPress={() => void add("photo")}
          />
          <Action
            label={busy === "video" ? "Sending video…" : "Add video"}
            kind="quiet"
            busy={busy === "video"}
            disabled={busy !== "" || full(media, "video")}
            onPress={() => void add("video")}
          />
        </>
      )}
      <Action label="Done" onPress={() => router.back()} />
    </FormScreen>
  );
}

export default function ChurchMediaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <MediaForm id={id} />}</AuthGate>;
}
