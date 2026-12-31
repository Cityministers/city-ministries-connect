import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { ContactFace } from "@/components/ContactFace";
import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { addContact, ApiError, updateContact } from "@/lib/api.gen";
import { contactLimits, keepContact, type Contact } from "@/lib/contacts";
import { fonts } from "@/lib/kinds";
import { canPickPhoto, pickPhoto, type PickedPhoto } from "@/lib/photo";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** Add someone to the contact list, or change a contact already in it. */
export function ContactForm({ contact, giftChoices }: { contact?: Contact; giftChoices: string[] }) {
  const colors = useThemeColors();
  const toast = useToast();
  const [name, setName] = useState(contact?.name ?? "");
  const [profession, setProfession] = useState(contact?.profession ?? "");
  const [gifts, setGifts] = useState<string[]>(contact?.gifts ?? []);
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const [notes, setNotes] = useState(contact?.notes ?? "");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [photoGone, setPhotoGone] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const nameError = name.trim() ? "" : "Add this person's name.";
  const shown = photo?.uri ?? (photoGone ? null : (contact?.photoUrl ?? null));
  const full = gifts.length >= contactLimits.gifts;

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

  function toggle(gift: string) {
    setGifts((now) =>
      now.includes(gift) ? now.filter((g) => g !== gift) : full ? now : [...now, gift],
    );
  }

  async function save() {
    setTried(true);
    if (nameError) return;
    setBusy(true);
    setError("");
    const fields = {
      name: name.trim(),
      profession: profession.trim(),
      gifts,
      phone: phone.trim(),
      email: email.trim(),
      notes: notes.trim(),
      ...(photo ? { photo: photo.base64 } : {}),
    };
    try {
      const saved = contact
        ? await updateContact({
            id: contact.id,
            ...fields,
            ...(photoGone && !photo ? { removePhoto: true } : {}),
          })
        : await addContact(fields);
      keepContact(saved);
      toast.show({ message: contact ? "Contact saved" : `${saved.name} added to your contacts` });
      router.back();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 400 || status === 413
          ? "That photo could not be used. Choose a different one."
          : status === 404
            ? "This contact is no longer in your list."
            : status === 409
              ? "Your contact list is full. Remove someone to add another."
              : "We couldn't save this contact. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{contact ? "Edit contact" : "Add a contact"}</Heading>

      <View className="flex-row items-center gap-inset">
        <ContactFace url={shown} size={96} />
        <View className="flex-1 items-start">
          {canPickPhoto ? (
            <Pressable
              onPress={() => void choose()}
              disabled={choosing}
              accessibilityRole="button"
              accessibilityLabel={shown ? "Choose a different photo" : "Add a photo"}
              className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
            >
              {choosing ? (
                <ActivityIndicator color={colors.foreground} />
              ) : (
                <SymbolView
                  {...symbolProps("photo.on.rectangle")}
                  size={22}
                  tintColor={colors.foreground}
                  style={{ width: 22, height: 22 }}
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
                {shown ? "Change photo" : "Add a photo"}
              </Text>
            </Pressable>
          ) : (
            <Note>Update the app to add a photo.</Note>
          )}
          {shown ? (
            <TextLink
              label="Remove photo"
              onPress={() => {
                setPhoto(null);
                setPhotoGone(true);
              }}
            />
          ) : null}
        </View>
      </View>
      {photoError ? <Note tone="error">{photoError}</Note> : null}

      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="First and last name"
        maxLength={contactLimits.name}
        autoCapitalize="words"
        error={tried ? nameError : ""}
      />
      <Field
        label="Profession or trade (optional)"
        value={profession}
        onChangeText={setProfession}
        placeholder="For example: Nurse, electrician, teacher"
        maxLength={contactLimits.profession}
      />

      <View className="gap-stack">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          Gifts (optional)
        </Text>
        <Note>
          {full
            ? `That's the most one contact can have (${contactLimits.gifts}). Tap one to take it off.`
            : "Tap each gift you see in this person."}
        </Note>
        <View className="flex-row flex-wrap gap-stack">
          {giftChoices.map((gift) => {
            const on = gifts.includes(gift);
            return (
              <Pressable
                key={gift}
                onPress={() => toggle(gift)}
                accessibilityRole="checkbox"
                accessibilityLabel={gift}
                accessibilityState={{ checked: on, disabled: full && !on }}
                aria-checked={on}
                className={
                  on
                    ? "min-h-[44px] items-center justify-center rounded-control bg-primary px-inset active:opacity-80"
                    : "min-h-[44px] items-center justify-center rounded-control bg-secondary px-inset active:opacity-80"
                }
                style={{ opacity: full && !on ? 0.5 : 1 }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodyBold,
                    fontSize: 16,
                    lineHeight: 21,
                    color: on ? colors.primaryForeground : colors.foreground,
                  }}
                >
                  {gift}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field
        label="Phone (optional)"
        value={phone}
        onChangeText={setPhone}
        placeholder="Used to start a text to them"
        keyboardType="phone-pad"
        maxLength={contactLimits.phone}
      />
      <Field
        label="Email (optional)"
        value={email}
        onChangeText={setEmail}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={contactLimits.email}
      />
      <Field
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="How you met, what they offered to help with, what to pray for"
        multiline
        max={contactLimits.notes}
        help="Only you can see your notes."
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label={contact ? "Save changes" : "Save contact"} onPress={() => void save()} busy={busy} />
    </FormScreen>
  );
}
