import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { GoogleButton } from "@/components/GoogleButton";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { createAccount } from "@/lib/account";
import { goNext } from "@/lib/auth-flow";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { useMe } from "@/lib/me";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function SignUpScreen() {
  const { next, church } = useLocalSearchParams<{ next?: string; church?: string }>();
  const forChurch = church === "1";
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const home = useHome();
  const { signedIn, me } = useMe();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  useEffect(() => {
    if (!signedIn || !me) return;
    if (me.onboarded) goNext(next);
    else router.replace({ pathname: "/welcome", params: next ? { next } : {} });
  }, [signedIn, me, next]);

  const open = (url: string | undefined) => {
    if (url) void WebBrowser.openBrowserAsync(url);
  };

  async function withEmail() {
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Choose a password of at least 8 characters.");
    if (!agreed)
      return setError("Please agree to the Terms and Privacy Policy to create an account.");
    setBusy("email");
    setError("");
    try {
      const signedInNow = await createAccount(address, password, home.data?.siteUrl || undefined);
      if (!signedInNow) setSentTo(address);
    } catch {
      setError(
        "We couldn't create that account. The email may already be in use — try signing in instead.",
      );
    }
    setBusy(null);
  }

  async function withGoogle() {
    if (!agreed)
      return setError("Please agree to the Terms and Privacy Policy to create an account.");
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

  if (sentTo) {
    return (
      <FormScreen>
        <Heading>Check your email</Heading>
        <Note tone="plain">{`We sent a confirmation link to ${sentTo}. Open it, then come back here and sign in.`}</Note>
        <Action
          label="Sign in"
          onPress={() => router.replace({ pathname: "/sign-in", params: next ? { next } : {} })}
        />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <View className="gap-stack">
        <Heading>{forChurch ? "Register a church" : "Create account"}</Heading>
        <Note>
          {forChurch
            ? "Step 1 of 2: create the account of the person who will look after your church's page. Next you'll add the church itself."
            : "An account lets you post ministries, needs and prayers. Browsing never needs one."}
        </Note>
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
        autoComplete="new-password"
        textContentType="newPassword"
        help="At least 8 characters."
      />
      {/* One line: the box ticks, the two underlined names open the documents. */}
      <View className="min-h-[52px] flex-row items-center gap-item">
        <Pressable
          onPress={() => setAgreed((value) => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          aria-checked={agreed}
          accessibilityLabel="I agree to the Terms and Privacy Policy"
          hitSlop={8}
          className="min-h-[44px] justify-center active:opacity-70"
        >
          <View
            className="h-[30px] w-[30px] items-center justify-center rounded-control"
            style={{
              borderWidth: 2,
              borderColor: agreed ? colors.primary : colors.mutedForeground,
              backgroundColor: agreed ? colors.primary : "transparent",
            }}
          >
            {agreed ? (
              <SymbolView
                {...symbolProps("checkmark")}
                size={20}
                tintColor={colors.primaryForeground}
                style={{ width: 20, height: 20 }}
              />
            ) : null}
          </View>
        </Pressable>
        <Text
          className="flex-1"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          onPress={() => setAgreed((value) => !value)}
          style={{
            fontFamily: fonts.body,
            fontSize: width < 340 ? 13 : width < 380 ? 14 : 16,
            lineHeight: 24,
            color: colors.foreground,
          }}
        >
          I agree to the{" "}
          <Text
            accessibilityRole="link"
            onPress={() => open(home.data?.termsUrl)}
            style={{ textDecorationLine: "underline" }}
          >
            Terms
          </Text>{" "}
          and{" "}
          <Text
            accessibilityRole="link"
            onPress={() => open(home.data?.privacyUrl)}
            style={{ textDecorationLine: "underline" }}
          >
            Privacy Policy
          </Text>
        </Text>
      </View>
      {error ? <Note tone="error">{error}</Note> : null}
      <Action
        label="Create account"
        onPress={() => void withEmail()}
        busy={busy === "email"}
        disabled={busy === "google"}
      />
      <GoogleButton onPress={() => void withGoogle()} busy={busy === "google"} />
      {forChurch ? null : (
        <View className="gap-stack">
          <Note>Signing up a church?</Note>
          <Action
            label="Register a church"
            kind="quiet"
            onPress={() =>
              router.replace({ pathname: "/sign-up", params: { next: "/new-church", church: "1" } })
            }
          />
        </View>
      )}
      <View className="gap-stack">
        <Note>Already have an account?</Note>
        <Action
          label="Sign in"
          kind="quiet"
          onPress={() => router.replace({ pathname: "/sign-in", params: next ? { next } : {} })}
        />
      </View>
    </FormScreen>
  );
}
