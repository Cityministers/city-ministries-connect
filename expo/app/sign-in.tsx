import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { GoogleButton } from "@/components/GoogleButton";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { goNext } from "@/lib/auth-flow";
import { useMe } from "@/lib/me";
import { signIn } from "@/lib/supabase-auth";

export default function SignInScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signedIn, me } = useMe();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState("");

  // Signed in (here, or by returning from Google): carry on to where they were going.
  useEffect(() => {
    if (!signedIn || !me) return;
    if (me.onboarded) goNext(next);
    else router.replace({ pathname: "/welcome", params: next ? { next } : {} });
  }, [signedIn, me, next]);

  async function withEmail() {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy("email");
    setError("");
    try {
      await signIn(email.trim(), password);
    } catch {
      setError(
        "That email and password don't match an account. If you just signed up, confirm your email first.",
      );
      setBusy(null);
    }
  }

  async function withGoogle() {
    setBusy("google");
    setError("");
    const result = await lovable.auth.signInWithOAuth("google");
    if (
      result.error &&
      !(result.error instanceof NativeSignInError && result.error.code === "cancelled")
    ) {
      setError("Google sign-in didn't finish. Please try again.");
    }
    if (!result.redirected) setBusy(null);
  }

  return (
    <FormScreen>
      <View className="gap-stack">
        <Heading>Sign in</Heading>
        <Note>Use the same account as on the City Ministers website.</Note>
      </View>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={() => void withEmail()}
      />
      {error ? <Note tone="error">{error}</Note> : null}
      <Action
        label="Sign in"
        onPress={() => void withEmail()}
        busy={busy === "email"}
        disabled={busy === "google"}
      />
      <TextLink label="Forgot your password?" onPress={() => router.push("/forgot-password")} />
      <GoogleButton onPress={() => void withGoogle()} busy={busy === "google"} />
      <View className="gap-stack">
        <Note>New to City Ministers?</Note>
        <Action
          label="Create account"
          kind="quiet"
          onPress={() => router.replace({ pathname: "/sign-up", params: next ? { next } : {} })}
        />
      </View>
    </FormScreen>
  );
}
