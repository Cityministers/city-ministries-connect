import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { EventPicture } from "@/components/EventShelf";
import { Action, FormScreen, Heading, Note } from "@/components/Form";
import { getCommunityEvent, cancelCommunityEvent } from "@/lib/api.gen";
import { eventWhen, sampleEvents, type EventItem } from "@/lib/events";
import { useSession } from "@/lib/supabase-auth";
import { View } from "react-native";
export default function EventDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [cancelFailed, setCancelFailed] = useState(false);
  const [ticket, setTicket] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      setFailed(false);
      setEvent(null);
      const sample = sampleEvents().find((e) => e.id === id);
      if (sample) {
        setEvent(sample);
        return;
      }
      void getCommunityEvent({ id })
        .then((e) => {
          if (live) setEvent(e);
        })
        .catch(() => {
          if (live) setFailed(true);
        });
      return () => {
        live = false;
      };
    }, [id, session?.user.id, ticket]),
  );
  async function cancel() {
    setBusy(true);
    setCancelFailed(false);
    try {
      await cancelCommunityEvent({ id });
      setEvent((e) => (e ? { ...e, canceled: true } : null));
      setConfirm(false);
    } catch {
      setCancelFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <FormScreen>
      {failed ? (
        <>
          <Heading>Event unavailable</Heading>
          <Note>This event couldn’t be opened.</Note>
          <Action label="Try again" onPress={() => setTicket((t) => t + 1)} />
        </>
      ) : !event ? (
        <View className="gap-item" accessibilityLabel="Loading event">
          <View className="h-[36px] rounded-control bg-muted" />
          <View className="h-[132px] rounded-control bg-muted" />
        </View>
      ) : (
        <>
          {event.picture ? <EventPicture event={event} height={200} rounded={14} /> : null}
          <Heading>{event.title}</Heading>
          {event.sample ? <Note>Sample event — fictional details for testing.</Note> : null}
          {event.canceled ? <Note>This event has been canceled.</Note> : null}
          <Note tone="plain">{event.host}</Note>
          <Note tone="plain">{event.description}</Note>
          <Note tone="plain">{eventWhen(event)}</Note>
          <Note tone="plain">{event.venue}</Note>
          <Note>{[event.city, event.zip].filter(Boolean).join(", ")}</Note>
          {!event.sample ? (
            <Action
              label="View hosting church"
              kind="quiet"
              onPress={() =>
                router.push({ pathname: "/church/[id]", params: { id: event.churchId } })
              }
            />
          ) : null}
          {event.canEdit && !event.canceled ? (
            <>
              <Action
                label="Edit event"
                onPress={() => router.push({ pathname: "/events/new", params: { id: event.id } })}
              />
              {confirm ? (
                <>
                  <Note>Cancel this event and remove it from upcoming events?</Note>
                  <Action
                    label="Yes, cancel event"
                    kind="danger"
                    busy={busy}
                    onPress={() => void cancel()}
                  />
                  <Action label="Keep event" kind="quiet" onPress={() => setConfirm(false)} />
                </>
              ) : (
                <Action label="Cancel event" kind="danger" onPress={() => setConfirm(true)} />
              )}
              {cancelFailed ? (
                <Note tone="error">The event wasn’t canceled. Please try again.</Note>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </FormScreen>
  );
}
