import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { sendTeamMessage } from "@/lib/api.gen";
import { messageLimits } from "@/lib/limits";

const topics = {
  contact: {
    heading: "Contact us",
    note: "Questions, ideas or prayer requests: send them our way. We answer at the email on your account.",
    label: "Your message",
    send: "Send message",
    done: "Thank you. Your message is on its way to our team.",
  },
  problem: {
    heading: "Report a problem",
    note: "Tell us what went wrong in the app, or about a member or church that worries you. To report one post, open it and choose Report this post. If someone is in danger, call your local emergency number first.",
    label: "What happened?",
    send: "Send report",
    done: "Thank you. Our team will look into it.",
  },
} as const;

function MessageForm({ topic }: { topic: keyof typeof topics }) {
  const words = topics[topic];
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const tooShort =
    message.trim().length < messageLimits.message.min ? "Write at least a few words." : "";

  async function send() {
    setTried(true);
    if (tooShort) return;
    setBusy(true);
    setError("");
    try {
      await sendTeamMessage({ topic, message: message.trim() });
      toast.show({ message: words.done, duration: 6000 });
      router.back();
    } catch {
      setError("We couldn't send that. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{words.heading}</Heading>
      <Note>{words.note}</Note>
      <Field
        label={words.label}
        value={message}
        onChangeText={setMessage}
        multiline
        max={messageLimits.message.max}
        error={tried ? tooShort || undefined : undefined}
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label={words.send} onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}

export default function MessageScreen() {
  const params = useLocalSearchParams<{ topic: string }>();
  const topic = params.topic === "problem" ? "problem" : "contact";
  return <AuthGate>{() => <MessageForm topic={topic} />}</AuthGate>;
}
