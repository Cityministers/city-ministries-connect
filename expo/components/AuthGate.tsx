import { Redirect, usePathname } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { Action, FormScreen, Note } from "@/components/Form";
import { useMe, type Me } from "@/lib/me";

/**
 * Wraps a screen that needs an account. A visitor is sent to sign in and comes straight back;
 * a new member gives their name and place once first.
 */
export function AuthGate({
  children,
  allowNew = false,
}: {
  children: (me: Me) => ReactNode;
  allowNew?: boolean;
}) {
  const { signedIn, loading, me, failed, reload } = useMe();
  const here = usePathname();
  if (loading) {
    return (
      <FormScreen>
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[36px] w-2/3 rounded-control bg-muted" />
          <View className="h-[52px] rounded-control bg-muted" />
          <View className="h-[52px] rounded-control bg-muted" />
        </View>
      </FormScreen>
    );
  }
  if (!signedIn) return <Redirect href={{ pathname: "/sign-in", params: { next: here } }} />;
  if (failed || !me) {
    return (
      <FormScreen>
        <Note tone="plain">
          We couldn't load your account. Check your connection and try again.
        </Note>
        <Action label="Try again" onPress={() => void reload()} />
      </FormScreen>
    );
  }
  if (!me.onboarded && !allowNew)
    return <Redirect href={{ pathname: "/welcome", params: { next: here } }} />;
  return <>{children(me)}</>;
}
