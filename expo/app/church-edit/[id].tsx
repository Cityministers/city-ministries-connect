import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, getChurchEditing, updateChurchDetails } from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";
import { churchLimits, limits } from "@/lib/limits";

/** The church changes what its page says; the same fields as registering it. */
function EditForm({ id }: { id: string }) {
  const toast = useToast();
  const [state, setState] = useState<"loading" | "ready" | "failed" | "not-yours">("loading");
  const [ticket, setTicket] = useState(0);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [serviceTimes, setServiceTimes] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    setState("loading");
    getChurchEditing({ id })
      .then(({ details }) => {
        if (!live) return;
        setName(details.name);
        setDescription(details.description);
        setAddress(details.address);
        setCity(details.city);
        setZip(details.zip);
        setServiceTimes(details.serviceTimes);
        setPhone(details.phone);
        setWebsite(details.website);
        setState("ready");
      })
      .catch((problem) => {
        if (!live) return;
        setState(problem instanceof ApiError && problem.status === 403 ? "not-yours" : "failed");
      });
    return () => {
      live = false;
    };
  }, [id, ticket]);

  const nameError = name.trim().length < churchLimits.name.min ? "Enter the church's name." : "";
  const zipError = zip.trim().length < 3 ? "Enter the church's ZIP or postal code." : "";

  async function save() {
    setTried(true);
    if (nameError || zipError) return;
    setBusy(true);
    setError("");
    try {
      const saved = await updateChurchDetails({
        id,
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
        message: saved.located
          ? "Your church's page is updated"
          : "Saved. We couldn't find that address for the map yet.",
        duration: saved.located ? undefined : 6000,
      });
      router.back();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 400
          ? "Some of those details can't be saved. Check the name and postal code and try again."
          : failure instanceof ApiError && failure.status === 403
            ? "Only the church itself can change its page."
            : "We couldn't save that. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  if (state === "loading")
    return (
      <FormScreen>
        <View className="gap-item" accessibilityLabel="Loading church details">
          <View className="h-[36px] rounded-control bg-muted" />
          <View className="h-[56px] rounded-control bg-muted" />
          <View className="h-[120px] rounded-control bg-muted" />
          <View className="h-[56px] rounded-control bg-muted" />
        </View>
      </FormScreen>
    );
  if (state !== "ready")
    return (
      <FormScreen>
        <Heading>Edit church</Heading>
        <Note>
          {state === "not-yours"
            ? "Only the church itself can change its page."
            : "We couldn't load the church's details. Check your connection and try again."}
        </Note>
        {state === "failed" ? (
          <Action label="Try again" onPress={() => setTicket((n) => n + 1)} />
        ) : null}
      </FormScreen>
    );

  return (
    <FormScreen>
      <Heading>Edit church</Heading>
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
      <Action label="Save changes" onPress={() => void save()} busy={busy} />
    </FormScreen>
  );
}

export default function ChurchEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <EditForm id={id} />}</AuthGate>;
}
