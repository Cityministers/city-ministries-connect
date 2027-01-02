import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Action, Note } from "@/components/Form";
import { askIfAvailable } from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { goSignIn } from "@/lib/auth-flow";
import { useSession } from "@/lib/supabase-auth";

/**
 * The two ways to reach whoever posted a ministry or a need: "Are you available?", sent in one
 * tap with no typing, and Message, which opens the box for a full note.
 */
export function QuickAsk({ kind, id }: { kind: "ministries" | "needs"; id: string }) {
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const path = `/post/${kind}/${id}`;
  const one = kind === "needs" ? ("need" as const) : ("ministry" as const);

  async function ask() {
    if (!session) return goSignIn(path);
    setBusy(true);
    setError("");
    try {
      await askIfAvailable({ kind: one, id });
      setSent(true);
    } catch (problem) {
      setError(serverWords(problem) || "We couldn't send that. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <View className="gap-stack">
      {sent ? (
        <Note tone="plain">Sent. Find the answer under Messages.</Note>
      ) : (
        <Action label="Are you available?" kind="quiet" busy={busy} onPress={() => void ask()} />
      )}
      {error ? <Note tone="error">{error}</Note> : null}
      <Action
        label="Message"
        onPress={() =>
          router.push({ pathname: "/contact/[id]", params: { id, ...(one === "need" ? { kind: "need" } : {}) } })
        }
      />
    </View>
  );
}
