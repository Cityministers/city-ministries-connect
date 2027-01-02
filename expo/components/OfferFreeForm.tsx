import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";

import { AUDIENCE_ERROR, AudienceChoice, type Audience } from "@/components/AudienceChoice";
import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, offerFreeItem } from "@/lib/api.gen";
import { fonts } from "@/lib/kinds";
import { freeLimits } from "@/lib/limits";
import { canPickPhoto, pickPhoto, type PickedPhoto } from "@/lib/photo";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** Offer something at no cost: on your own for everyone nearby, or in a church's Free section. */
export function OfferFreeForm({ churchId }: { churchId?: string }) {
  const colors = useThemeColors();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  // Opened from a church's page, the item already has its board.
  const [audience, setAudience] = useState<Audience | null>(null);
  const audienceError = !churchId && !audience ? AUDIENCE_ERROR : "";
  const profileOnly = !churchId && audience === "profile";

  const titleError =
    title.trim().length < freeLimits.title.min ? "Say what you are giving away." : "";

  async function choose() {
    setChoosing(true);
    setPhotoError("");
    try {
      const picked = await pickPhoto();
      if (picked) setPhoto(picked);
    } catch (failure) {
      setPhotoError(
        failure instanceof Error && failure.message === "too-large"
          ? "That photo is too large. Choose a different one."
          : "We couldn't open that photo. Choose a different one.",
      );
    }
    setChoosing(false);
  }

  async function send() {
    setTried(true);
    // No photo, no post.
    if (titleError || !photo || audienceError) return;
    setBusy(true);
    setError("");
    try {
      const made = await offerFreeItem({
        ...(churchId ? { churchId } : {}),
        title: title.trim(),
        description: description.trim(),
        photo: photo.base64,
        ...(anonymous && !profileOnly ? { anonymous: true } : {}),
        ...(!churchId && audience ? { audience } : {}),
      });
      toast.show({
        message: made.pending
          ? "Sent to the church for approval"
          : profileOnly
            ? "Posted to your profile only"
            : "Your item is listed",
      });
      router.back();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 403
          ? failure instanceof ApiError && /confirm/i.test(JSON.stringify(failure.body ?? ""))
            ? "Confirm your email before posting a free item. Open the link we emailed you, then try again."
            : "Only members of this church can offer something on its Free board."
          : status === 404
            ? "This church is no longer listed."
            : status === 503
              ? "We couldn't check your photo right now. Try again in a minute."
              : status === 400 && /can't be posted/i.test(JSON.stringify(failure instanceof ApiError ? (failure.body ?? "") : ""))
                ? "This photo can't be posted here. Choose a different one."
                : status === 400 || status === 413
                  ? "That photo could not be used. Choose a different one."
              : "We couldn't list your item. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{churchId ? "Offer something free" : "Post a free item"}</Heading>
      <Note>For things you are giving away at no cost. Never ask for money here.</Note>
      {churchId ? (
        <Note>The church looks at each item before it appears on its Free board.</Note>
      ) : null}

      <View className="gap-stack">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          Photo
        </Text>
        {photo ? (
          <View className="gap-stack">
            <Image
              source={{ uri: photo.uri }}
              contentFit="cover"
              accessibilityLabel="The photo you chose"
              style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 14 }}
            />
            <View className="flex-row flex-wrap gap-x-group">
              <TextLink label="Choose a different photo" onPress={() => void choose()} />
              <TextLink label="Remove photo" onPress={() => setPhoto(null)} />
            </View>
          </View>
        ) : canPickPhoto ? (
          <Pressable
            onPress={() => void choose()}
            disabled={choosing}
            accessibilityRole="button"
            accessibilityLabel="Add a photo"
            className="min-h-[120px] items-center justify-center gap-stack rounded-control bg-input active:opacity-80"
            style={{ borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" }}
          >
            {choosing ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                {...symbolProps("photo.on.rectangle")}
                size={32}
                tintColor={colors.primary}
                style={{ width: 32, height: 32 }}
              />
            )}
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 17,
                lineHeight: 22,
                color: colors.foreground,
              }}
            >
              Add a photo
            </Text>
          </Pressable>
        ) : (
          <Note>Update the app to add a photo. A free item needs one.</Note>
        )}
        {photoError ? <Note tone="error">{photoError}</Note> : null}
        {tried && !photo && !photoError ? (
          <Note tone="error">Add a photo of the item. It can't be posted without one.</Note>
        ) : (
          <Note>Every photo is checked before it appears. No nudity or violence.</Note>
        )}
      </View>

      <Field
        label="What is it?"
        value={title}
        onChangeText={setTitle}
        placeholder="For example: Winter coats, all sizes"
        maxLength={freeLimits.title.max}
        error={tried ? titleError : ""}
      />
      <Field
        label="Details (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Condition, and where and when to pick it up"
        multiline
        max={freeLimits.description}
      />
      {churchId ? null : (
        <AudienceChoice
          value={audience}
          onChange={setAudience}
          error={tried ? audienceError || undefined : undefined}
        />
      )}
      {profileOnly ? null : (
      <View className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-inset py-stack">
        <View className="flex-1">
          <Note tone="plain">Give anonymously</Note>
          <Note>
            {anonymous
              ? "Your name and picture stay off this item. People can still message you about it."
              : "Your name and picture show on this item."}
          </Note>
        </View>
        <Switch
          accessibilityLabel="Give anonymously"
          value={anonymous}
          onValueChange={setAnonymous}
          trackColor={{ true: colors.primary }}
        />
      </View>
      )}
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="List this item" onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}
