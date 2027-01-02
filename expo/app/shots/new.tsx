import { serverWords } from "@/lib/api-words";
import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, startShot, submitShot } from "@/lib/api.gen";
import { fonts } from "@/lib/kinds";
import { hasPlace, limits, shotLimits } from "@/lib/limits";
import { useMe } from "@/lib/me";
import { canPickPhoto, pickVideo, sendFile, type PickedVideo } from "@/lib/photo";
import { lengthProblem, shotKind, shotLength } from "@/lib/shots";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { videoCover, type VideoCover, videoStills } from "@/lib/video-cover";

type Chosen = { video: PickedVideo; seconds: number; cover: VideoCover | null; frames: string[] };

function ShotForm() {
  const colors = useThemeColors();
  const toast = useToast();
  const { me } = useMe();
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [kind, setKind] = useState<"tour" | "concern">("tour");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [placed, setPlaced] = useState(false);
  const [onHome, setOnHome] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  // Starts from the member's own place, as the website's form does.
  useEffect(() => {
    if (!me || placed) return;
    setPlaced(true);
    setCity((now) => now || me.city || "");
    setZip((now) => now || me.zip || "");
  }, [me, placed]);

  const titleError =
    title.trim().length < shotLimits.title.min ? "Give your story a short title." : "";
  const placeError = hasPlace(city, zip) ? "" : "Enter a city or a postal code.";

  async function choose() {
    setChoosing(true);
    setVideoError("");
    try {
      const video = await pickVideo();
      if (video) {
        const facts = await videoCover(video.uri);
        const seconds = video.seconds ?? facts.seconds;
        const problem = lengthProblem(seconds, shotLimits.seconds);
        if (problem || seconds == null) setVideoError(problem);
        else setChosen({ video, seconds, cover: facts.cover, frames: await videoStills(video.uri, seconds) });
      }
    } catch (failure) {
      const reason = failure instanceof Error ? failure.message : "";
      setVideoError(
        reason === "too-large"
          ? "That video is larger than 50 MB. Choose a smaller one."
          : reason === "unsupported"
            ? "That kind of video can't be added. Choose an MP4 or MOV."
            : "We couldn't open that video. Choose a different one.",
      );
    }
    setChoosing(false);
  }

  async function send() {
    setTried(true);
    if (!chosen) return setVideoError("Choose a video first.");
    if (titleError || placeError) return;
    setBusy(true);
    setError("");
    try {
      const { uploadUrl, uploadId } = await startShot({ type: chosen.video.type });
      await sendFile(uploadUrl, chosen.video);
      await submitShot({
        uploadId,
        kind,
        title: title.trim(),
        description: description.trim(),
        city: city.trim(),
        zip: zip.trim(),
        seconds: chosen.seconds,
        onHome,
        ...(chosen.cover ? { cover: chosen.cover.base64 } : {}),
        ...(chosen.frames.length ? { frames: chosen.frames } : {}),
      });
      toast.show({
        message: "Sent for approval. You'll get a notice when it's live.",
        duration: 6000,
      });
      router.back();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        /can't be posted/i.test(serverWords(failure))
          ? "This video can't be posted here. Choose a different one."
          : status === 409
          ? "You already have stories waiting for approval. Wait for those first."
          : status === 422
            ? "We couldn't find that place on the map. Check the city or postal code."
            : status === 403
              ? "Confirm your email before posting a story, then try again."
              : failure instanceof Error && failure.message === "too-large"
                ? "That video is larger than 50 MB. Choose a smaller one."
                : "Your story wasn't sent. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  const label = { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22 } as const;
  return (
    <FormScreen>
      <Heading>Post a video</Heading>
      <Note>
        A story is a video of 1 to 3 minutes showing your neighborhood or something it needs. Our
        team looks at each one before it appears.
      </Note>

      <View className="gap-stack">
        <Text style={{ ...label, color: colors.foreground }}>Video</Text>
        {chosen ? (
          <View className="gap-stack">
            <View className="flex-row items-center gap-item">
              {chosen.cover ? (
                <Image
                  source={{ uri: chosen.cover.uri }}
                  contentFit="cover"
                  accessibilityLabel="A still from the video you chose"
                  style={{ width: 90, height: 160, borderRadius: 12 }}
                />
              ) : (
                <View
                  className="items-center justify-center rounded-control bg-muted"
                  style={{ width: 90, height: 160 }}
                >
                  <SymbolView
                    {...symbolProps("play.circle")}
                    size={36}
                    tintColor={colors.mutedForeground}
                    style={{ width: 36, height: 36 }}
                  />
                </View>
              )}
              <Text className="flex-1" style={{ ...label, color: colors.foreground }}>
                {`Video chosen · ${shotLength(chosen.seconds)}`}
              </Text>
            </View>
            <TextLink label="Choose a different video" onPress={() => void choose()} />
          </View>
        ) : canPickPhoto ? (
          <Pressable
            onPress={() => void choose()}
            disabled={choosing}
            accessibilityRole="button"
            accessibilityLabel="Choose a video"
            className="min-h-[120px] items-center justify-center gap-stack rounded-control bg-input active:opacity-80"
            style={{ borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" }}
          >
            {choosing ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                {...symbolProps("video")}
                size={32}
                tintColor={colors.primary}
                style={{ width: 32, height: 32 }}
              />
            )}
            <Text style={{ ...label, color: colors.foreground }}>Choose a 1–3 minute video</Text>
          </Pressable>
        ) : (
          <Note>Update the app to choose a video from your library.</Note>
        )}
        {videoError ? <Note tone="error">{videoError}</Note> : null}
      </View>

      <View className="gap-stack">
        <Text style={{ ...label, color: colors.foreground }}>What is it?</Text>
        <View className="flex-row gap-stack" accessibilityRole="radiogroup">
          {(["tour", "concern"] as const).map((option) => {
            const on = kind === option;
            return (
              <Pressable
                key={option}
                onPress={() => setKind(option)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                accessibilityLabel={shotKind(option)}
                className={
                  on
                    ? "min-h-[56px] flex-1 items-center justify-center rounded-control bg-primary px-stack py-stack active:opacity-80"
                    : "min-h-[56px] flex-1 items-center justify-center rounded-control bg-secondary px-stack py-stack active:opacity-80"
                }
              >
                <Text
                  style={{
                    ...label,
                    textAlign: "center",
                    color: on ? colors.primaryForeground : colors.foreground,
                  }}
                >
                  {shotKind(option)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        max={shotLimits.title.max}
        maxLength={shotLimits.title.max}
        error={tried ? titleError : ""}
      />
      <Field
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        multiline
        max={shotLimits.description}
        maxLength={shotLimits.description}
      />
      <Field
        label="City"
        value={city}
        onChangeText={setCity}
        maxLength={limits.city}
        error={tried ? placeError : ""}
      />
      <Field
        label="Postal code / ZIP"
        value={zip}
        onChangeText={setZip}
        maxLength={limits.zip}
        autoCapitalize="characters"
      />

      <View className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-inset py-stack">
        <View className="flex-1">
          <Note tone="plain">Also show on the home page</Note>
          <Note>
            {onHome
              ? "It appears in the home page's Stories row and on your profile."
              : "It appears on your profile only."}
          </Note>
        </View>
        <Switch
          accessibilityLabel="Also show on the home page"
          value={onHome}
          onValueChange={setOnHome}
          trackColor={{ true: colors.primary }}
        />
      </View>

      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="Send for approval" busy={busy} onPress={() => void send()} />
      {busy ? <Note>Uploading your video. Keep this page open.</Note> : null}
    </FormScreen>
  );
}

export default function NewShotScreen() {
  return (
    <AuthGate>
      {() => <ShotForm />}
    </AuthGate>
  );
}
