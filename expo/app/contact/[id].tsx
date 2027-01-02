import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { ApiError, contactMinister, contactPoster } from "@/lib/api.gen";
import { chatLimits } from "@/lib/limits";
import { ministerName, useMinisters } from "@/lib/ministers";
import { PRAYER_NOTE } from "@/lib/prayers";

type About = "ministry" | "need" | "prayer";

function ContactForm({ id, about }: { id: string; about: About }) {
  const need = about !== "ministry";
  const noun = about === "prayer" ? "prayer" : "need";
  const ministers = useMinisters("", id);
  const person = ministers.people?.find(
    (entry) => entry.id === id || entry.offers.some((offer) => offer.id === id),
  );
  const name = person ? ministerName(person) : "this member";
  const [body, setBody] = useState(about === "prayer" ? PRAYER_NOTE : "");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const empty = body.trim().length < chatLimits.body.min ? "Write your message first." : "";

  async function send() {
    setTried(true);
    if (empty) return;
    setBusy(true);
    setError("");
    try {
      const { conversationId } = need
        ? await contactPoster({ kind: about === "prayer" ? "prayer" : "need", id, body: body.trim() })
        : await contactMinister({ id, body: body.trim() });
      // The conversation takes this form's place, so Back returns to the person.
      router.replace(`/messages/${conversationId}`);
    } catch (problem) {
      const status = problem instanceof ApiError ? problem.status : 0;
      setError(
        status === 403
          ? "You can't message this member."
          : status === 404
            ? need
              ? `This ${noun} is no longer listed.`
              : "This person isn't offering anything right now."
            : status === 400
              ? about === "prayer"
                ? "This prayer was posted without a name, or it is your own."
                : need
                ? "This need has already been met, or it is your own."
                : "This is your own post."
              : "We couldn't send that. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{need ? `Message about this ${noun}` : `Contact ${name}`}</Heading>
      <Note>
        Your message goes to them inside City Ministers. They see your name, not your email or phone
        number. Find their answer under Messages in the menu.
      </Note>
      <Field
        label="Your message"
        value={body}
        onChangeText={setBody}
        multiline
        max={chatLimits.body.max}
        error={tried ? empty || undefined : undefined}
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="Send message" onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}

export default function ContactScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  return <AuthGate>{() => <ContactForm id={id} about={kind === "need" || kind === "prayer" ? kind : "ministry"} />}</AuthGate>;
}
