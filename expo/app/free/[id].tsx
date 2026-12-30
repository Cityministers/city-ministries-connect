import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, offerFreeItem } from "@/lib/api.gen";
import { freeLimits } from "@/lib/limits";

/** Offer something at no cost in a church's Free section; `id` is the church. */
function OfferForm({ churchId }: { churchId: string }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const titleError =
    title.trim().length < freeLimits.title.min ? "Say what you are giving away." : "";

  async function send() {
    setTried(true);
    if (titleError) return;
    setBusy(true);
    setError("");
    try {
      await offerFreeItem({ churchId, title: title.trim(), description: description.trim() });
      toast.show({ message: "Your item is listed" });
      router.back();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 403
          ? "Only members of this church can offer something here."
          : status === 404
            ? "This church is no longer listed."
            : "We couldn't list your item. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Offer something free</Heading>
      <Note>For things you are giving away at no cost. Never ask for money here.</Note>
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

export default function OfferFreeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <OfferForm churchId={id} />}</AuthGate>;
}
