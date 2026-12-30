import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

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
    if (titleError) return;
    setBusy(true);
    setError("");
    try {
      const made = await offerFreeItem({
        ...(churchId ? { churchId } : {}),
        title: title.trim(),
        description: description.trim(),
        ...(photo ? { photo: photo.base64 } : {}),
      });
      toast.show({
        message: made.pending ? "Sent to the church for approval" : "Your item is listed",
      });
      router.back();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 403
          ? failure instanceof ApiError && /confirm/i.test(JSON.stringify(failure.body ?? ""))
            ? "Confirm your email before posting a free item. Open the link we emailed you, then try again."
            : "Only members of this church can offer something here."
          : status === 404
            ? "This church is no longer listed."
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
          Photo (optional)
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
          <Note>Update the app to add a photo. You can still list your item without one.</Note>
        )}
        {photoError ? <Note tone="error">{photoError}</Note> : null}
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
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="List this item" onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}
