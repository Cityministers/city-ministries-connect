import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { ApiError, contactEventHost, getCommunityEvent } from "@/lib/api.gen";
import { chatLimits } from "@/lib/limits";

function ContactForm({ id }: { id: string }) {
  const [host, setHost] = useState("the hosting church");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const empty = body.trim().length < chatLimits.body.min ? "Write your message first." : "";

  useEffect(() => {
    let live = true;
    // The form works without the name; it only makes the heading friendlier.
    getCommunityEvent({ id })
      .then((event) => {
        if (live) setHost(event.host);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [id]);

  async function send() {
    setTried(true);
    if (empty) return;
    setBusy(true);
    setError("");
    try {
      const { conversationId } = await contactEventHost({ id, body: body.trim() });
      // The conversation takes this form's place, so Back returns to the event.
      router.replace(`/messages/${conversationId}`);
    } catch (problem) {
      const status = problem instanceof ApiError ? problem.status : 0;
      setError(
        status === 403
          ? "You can't message this church."
          : status === 404
            ? "This event is no longer available."
            : status === 400
              ? "This is your own event."
              : "We couldn't send that. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{`Message ${host}`}</Heading>
      <Note>
        Your message goes to the church hosting this event, inside City Ministers. They see your
        name, not your email or phone number. Find their answer under Messages in the menu.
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

export default function EventContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <ContactForm id={id} />}</AuthGate>;
}
