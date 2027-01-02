import { router } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { ChurchUploads, type ChosenUpload } from "@/components/ChurchUploads";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import {
  addChurchPhoto,
  ApiError,
  createChurch,
  finishChurchVideo,
  startChurchVideo,
} from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";
import { churchLimits, limits } from "@/lib/limits";
import type { Me } from "@/lib/me";
import { sendFile } from "@/lib/photo";
import { videoStills } from "@/lib/video-cover";

async function sendUpload(id: string, item: ChosenUpload) {
  if (item.video) {
    const frames = await videoStills(item.file.uri, item.file.seconds);
    const { uploadUrl, uploadId } = await startChurchVideo({ id, type: item.file.type });
    await sendFile(uploadUrl, item.file);
    await finishChurchVideo({ id, uploadId, frames });
  } else {
    await addChurchPhoto({ id, photo: item.photo.base64 });
  }
}

/** Sends the chosen photos and videos to the new church's page; returns how many did not go. */
async function sendUploads(id: string, chosen: ChosenUpload[]) {
  let missed = 0;
  for (const item of chosen) {
    try {
      await sendUpload(id, item);
    } catch (problem) {
      // A refusal is final; a hiccup on the way (or a check that was busy) gets one more try.
      const final = problem instanceof ApiError && problem.status < 500;
      try {
        if (final) throw problem;
        await sendUpload(id, item);
      } catch {
        missed += 1;
      }
    }
  }
  return missed;
}

function ChurchForm({ me }: { me: Me }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(me.city);
  const [zip, setZip] = useState(me.zip);
  const [serviceTimes, setServiceTimes] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [chosen, setChosen] = useState<ChosenUpload[]>([]);
  const [busy, setBusy] = useState<"" | "church" | "uploads">("");
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const nameError = name.trim().length < churchLimits.name.min ? "Enter the church's name." : "";
  const zipError = zip.trim().length < 3 ? "Enter the church's ZIP or postal code." : "";

  async function save() {
    setTried(true);
    if (nameError || zipError) return;
    setBusy("church");
    setError("");
    let made: Awaited<ReturnType<typeof createChurch>>;
    try {
      made = await createChurch({
        name: name.trim(),
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        zip: zip.trim(),
        serviceTimes: serviceTimes.trim(),
        phone: phone.trim(),
        website: website.trim(),
      });
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 400
          ? "Some of those details can't be saved. Check the name and postal code and try again."
          : "We couldn't register the church. Check your connection and try again.",
      );
      setBusy("");
      return;
    }
    // The church exists from here on, so nothing below may send the member back to register again.
    refreshFeed("churches");
    setBusy("uploads");
    const missed = chosen.length > 0 ? await sendUploads(made.id, chosen) : 0;
    if (missed > 0) {
      toast.show({
        message:
          missed === chosen.length && missed === 1
            ? "Your church is registered, but that upload wasn't added. Try adding it again here."
            : `Your church is registered, but ${missed} of ${chosen.length} uploads weren't added. Try adding them again here.`,
        duration: 8000,
      });
      router.replace({ pathname: "/church-media/[id]", params: { id: made.id } });
      return;
    }
    toast.show({
      message: made.located
        ? "Your church is registered"
        : "Your church is registered. We couldn't find the address for the map yet.",
      duration: made.located ? undefined : 6000,
    });
    router.replace({ pathname: "/church/[id]", params: { id: made.id } });
  }

  return (
    <FormScreen>
      <Heading>Register a church</Heading>
      <Note>
        Your church gets its own page, a pin on the map and a prayer wall. You look after it from
        this account.
      </Note>
      <ChurchUploads chosen={chosen} onChange={setChosen} locked={busy !== ""} />
      <Field
        label="Church name"
        value={name}
        onChangeText={setName}
        max={churchLimits.name.max}
        autoCapitalize="words"
        error={tried ? nameError || undefined : undefined}
      />
      <Field
        label="About the church (optional)"
        value={description}
        onChangeText={setDescription}
        multiline
        max={churchLimits.description}
      />
      <Field
        label="Street address (optional)"
        value={address}
        onChangeText={setAddress}
        maxLength={churchLimits.address}
        textContentType="streetAddressLine1"
        help="An address puts the church on its exact spot on the map."
      />
      <Field
        label="City"
        value={city}
        onChangeText={setCity}
        maxLength={limits.city}
        textContentType="addressCity"
      />
      <Field
        label="ZIP or postal code"
        value={zip}
        onChangeText={setZip}
        maxLength={limits.zip}
        autoCapitalize="characters"
        textContentType="postalCode"
        error={tried ? zipError || undefined : undefined}
      />
      <Field
        label="Service times (optional)"
        value={serviceTimes}
        onChangeText={setServiceTimes}
        maxLength={churchLimits.serviceTimes}
        help="For example: Sundays 9 and 11 am."
      />
      <Field
        label="Phone (optional)"
        value={phone}
        onChangeText={setPhone}
        maxLength={churchLimits.phone}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
      />
      <Field
        label="Website (optional)"
        value={website}
        onChangeText={setWebsite}
        maxLength={churchLimits.website}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        textContentType="URL"
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action
        label={busy === "uploads" && chosen.length > 0 ? "Adding photos and videos…" : "Register church"}
        onPress={() => void save()}
        busy={busy !== ""}
      />
    </FormScreen>
  );
}

export default function NewChurchScreen() {
  return <AuthGate>{(me) => <ChurchForm me={me} />}</AuthGate>;
}
