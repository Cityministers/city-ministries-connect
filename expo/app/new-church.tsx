import { router } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, createChurch } from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";
import { churchLimits, limits } from "@/lib/limits";
import type { Me } from "@/lib/me";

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
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const nameError = name.trim().length < churchLimits.name.min ? "Enter the church's name." : "";
  const zipError = zip.trim().length < 3 ? "Enter the church's ZIP or postal code." : "";

  async function save() {
    setTried(true);
    if (nameError || zipError) return;
    setBusy(true);
    setError("");
    try {
      const made = await createChurch({
        name: name.trim(),
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        zip: zip.trim(),
        serviceTimes: serviceTimes.trim(),
        phone: phone.trim(),
        website: website.trim(),
      });
      refreshFeed("churches");
      toast.show({
        message: made.located
          ? "Your church is registered"
          : "Your church is registered. We couldn't find the address for the map yet.",
        duration: made.located ? undefined : 6000,
      });
      router.replace("/churches");
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 400
          ? "Some of those details can't be saved. Check the name and postal code and try again."
          : "We couldn't register the church. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Register a church</Heading>
      <Note>
        Your church gets its own page, a pin on the map and a prayer wall. You look after it from
        this account.
      </Note>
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
      <Action label="Register church" onPress={() => void save()} busy={busy} />
    </FormScreen>
  );
}

export default function NewChurchScreen() {
  return <AuthGate>{(me) => <ChurchForm me={me} />}</AuthGate>;
}
