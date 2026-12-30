import { router } from "expo-router";
import { useState } from "react";

import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import { sendPasswordReset } from "@/lib/account";
import { useHome } from "@/lib/home";

export default function ForgotPasswordScreen() {
  const home = useHome();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function send() {
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Enter the email you signed up with.");
    setBusy(true);
    setError("");
    try {
      await sendPasswordReset(address, home.data?.resetPasswordUrl || undefined);
      setSent(true);
    } catch {
      setError("We couldn't send the email. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (sent) {
    return (
      <FormScreen>
        <Heading>Check your email</Heading>
        <Note tone="plain">
          If that email has an account, a link to choose a new password is on its way. Use the link,
          then come back and sign in.
        </Note>
        <Action label="Back to sign in" onPress={() => router.back()} />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Heading>Forgot your password?</Heading>
      <Note>Enter your email and we'll send you a link to choose a new one.</Note>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        error={error || undefined}
      />
      <Action label="Send the link" onPress={() => void send()} busy={busy} />
    </FormScreen>
  );
}
