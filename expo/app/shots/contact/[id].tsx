import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { ApiError, contactShotPoster } from "@/lib/api.gen";
import { useShots } from "@/lib/shots";
import { chatLimits } from "@/lib/limits";

function ContactForm({ id }: { id: string }) {
  const found = useShots("", id);
  const shot = found.shots?.find((entry) => entry.id === id);
  const [body, setBody] = useState("Hi! I saw your video.");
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
      const { conversationId } = await contactShotPoster({ id, body: body.trim() });
      // The conversation takes this form's place, so Back returns to the video.
      router.replace(`/messages/${conversationId}`);
    } catch (problem) {
      const status = problem instanceof ApiError ? problem.status : 0;
      setError(
        status === 403
          ? "You can't message this member."
          : status === 404
            ? "This video is no longer here."
            : status === 400
              ? "This is your own video."
              : "We couldn't send that. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{`Message ${shot?.author?.trim() || "the poster"}`}</Heading>
      <Note>
        {`Write about ${shot ? `"${shot.title}"` : "this video"}. Your message stays inside City Ministers: they see your name, not your email or phone number. Find their answer under Messages in the menu.`}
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

export default function ShotContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <ContactForm id={id} />}</AuthGate>;
}
