import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { updateMe } from "@/lib/api.gen";
import { goNext } from "@/lib/auth-flow";
import { hasPlace, limits } from "@/lib/limits";
import { useMe, type Me } from "@/lib/me";

function Details({ me, next }: { me: Me; next: string | undefined }) {
  const { reload } = useMe();
  const [name, setName] = useState(me.name);
  const [city, setCity] = useState(me.city);
  const [zip, setZip] = useState(me.zip);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const nameError = name.trim().length < limits.name.min ? "Enter your name." : "";
  const placeError = hasPlace(city, zip) ? "" : "Enter your city or ZIP code.";

  async function save() {
    setTried(true);
    if (nameError || placeError) return;
    setBusy(true);
    setError("");
    try {
      await updateMe({ name: name.trim(), city: city.trim(), zip: zip.trim() });
      await reload();
      // A new member is offered their home church once; someone registering a church goes straight there.
      if (!me.onboarded && next !== "/new-church" && next !== "/home-church")
        router.replace({ pathname: "/home-church", params: { first: "1", ...(next ? { next } : {}) } });
      else goNext(next);
    } catch {
      setError("We couldn't save your details. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{me.onboarded ? "Your details" : "Welcome"}</Heading>
      <Note>
        Your name shows on what you post. Your city or ZIP code puts your posts in the right
        neighborhood.
      </Note>
      <Field
        label="Your name"
        value={name}
        onChangeText={setName}
        max={limits.name.max}
        autoComplete="name"
        textContentType="name"
        error={tried ? nameError || undefined : undefined}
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
        error={tried ? placeError || undefined : undefined}
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label={me.onboarded ? "Save" : "Continue"} onPress={() => void save()} busy={busy} />
    </FormScreen>
  );
}

export default function WelcomeScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  return <AuthGate allowNew>{(me) => <Details me={me} next={next} />}</AuthGate>;
}
