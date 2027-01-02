import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthGate } from "@/components/AuthGate";
import { Action, FormScreen, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError, blockMember, unblockMember } from "@/lib/api.gen";
import { clearBlocked, refreshPosts } from "@/lib/blocks";
import { findPost } from "@/lib/feed";
import type { Kind } from "@/lib/kinds";

// A free item sits on a church's page, so it has no list of its own to return to.
const kinds: Record<string, { api: "ministry" | "need" | "prayer" | "free" | "shot"; feed: Kind | null }> = {
  ministries: { api: "ministry", feed: "ministries" },
  needs: { api: "need", feed: "needs" },
  prayers: { api: "prayer", feed: "prayers" },
  free: { api: "free", feed: null },
  shot: { api: "shot", feed: null },
};

function BlockForm({ kind, id }: { kind: (typeof kinds)[string]; id: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const author = kind.feed ? findPost(kind.feed, id)?.author : undefined;
  const who = author ?? "this member";

  async function block() {
    setBusy(true);
    setError("");
    try {
      const made = await blockMember({ kind: kind.api, id });
      clearBlocked();
      refreshPosts();
      toast.show({
        message: author ? `${author} is blocked` : "Member blocked",
        action: {
          label: "Undo",
          onPress: () => {
            void unblockMember({ id: made.id })
              .then(() => {
                clearBlocked();
                refreshPosts();
              })
              .catch(() =>
                toast.show({ message: "We couldn't undo that. Unblock them from the menu." }),
              );
          },
        },
      });
      // Ministries have no list page of their own: they live on the home page.
      if (!kind.feed) router.back();
      else router.dismissTo(kind.feed === "ministries" ? "/" : `/${kind.feed}`);
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      setError(
        status === 404
          ? "This post is no longer available."
          : status === 400
            ? "This is your own post, so there is nobody to block."
            : "We couldn't block this member. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{`Block ${who}?`}</Heading>
      <Note tone="plain">
        You will no longer see their ministries, needs or prayers, and they can't message you or
        send you notices. They are not told.
      </Note>
      <Note>You can unblock them any time from Menu, then Blocked members.</Note>
      {error ? <Note tone="error">{error}</Note> : null}
      <Action label="Block" kind="danger" onPress={() => void block()} busy={busy} />
      <Action label="Cancel" kind="quiet" onPress={() => router.back()} disabled={busy} />
    </FormScreen>
  );
}

export default function BlockScreen() {
  const params = useLocalSearchParams<{ kind: string; id: string }>();
  const kind = kinds[params.kind];
  if (!kind) {
    return (
      <FormScreen>
        <Note tone="plain">This member can't be blocked from here.</Note>
      </FormScreen>
    );
  }
  return <AuthGate>{() => <BlockForm kind={kind} id={params.id} />}</AuthGate>;
}
