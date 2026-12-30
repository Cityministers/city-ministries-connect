import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { EventComments } from "@/components/EventComments";
import { EventGallery, HostFace } from "@/components/EventMedia";
import { Action, FormScreen, Heading, Note } from "@/components/Form";
import { KindIcon } from "@/components/KindIcon";
import { Choice, symbol } from "@/components/PersonActions";
import { useToast } from "@/components/ui/Toast";
import { useEventAmen } from "@/lib/event-amen";
import { useHome } from "@/lib/home";
import { getCommunityEvent, cancelCommunityEvent } from "@/lib/api.gen";
import { eventShare, eventWhen, sampleEvents, type EventItem } from "@/lib/events";
import { useSession } from "@/lib/supabase-auth";
import { Share, View, type TextInputInstance } from "react-native";
/** Message the church, Amen, Comment and Share for one event. */
function EventButtons({
  event,
  comments,
  onComment,
}: {
  event: EventItem;
  comments: number;
  onComment: () => void;
}) {
  const toast = useToast();
  const home = useHome();
  const amen = useEventAmen(event);
  async function share() {
    try {
      await Share.share({ message: eventShare(event, home.data?.siteUrl) });
    } catch {
      toast.show({ message: "Sharing isn't available on this device" });
    }
  }
  return (
    <View className="gap-stack">
      {event.mine ? null : (
        <Action
          label={`Message ${event.host}`}
          onPress={() =>
            event.sample
              ? toast.show({ message: "This is a sample event. Messages work on real events." })
              : router.push({ pathname: "/events/contact/[id]", params: { id: event.id } })
          }
        />
      )}
      <View className="flex-row flex-wrap gap-stack">
        <Choice
          label={amen.amens > 0 ? `Amen · ${amen.amens}` : "Amen"}
          hint={amen.amened ? "You said Amen. Tap to take it back" : undefined}
          on={amen.amened}
          icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
          onPress={amen.toggle}
        />
        <Choice
          label={comments > 0 ? `Comment · ${comments}` : "Comment"}
          icon={symbol("bubble.left")}
          onPress={onComment}
        />
        <Choice label="Share" icon={symbol("square.and.arrow.up")} onPress={() => void share()} />
      </View>
    </View>
  );
}

export default function EventDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [cancelFailed, setCancelFailed] = useState(false);
  const [ticket, setTicket] = useState(0);
  const commentBox = useRef<TextInputInstance>(null);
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
          <EventGallery event={event} />
          <Heading>{event.title}</Heading>
          {event.sample ? <Note>Sample event — fictional details for testing.</Note> : null}
          {event.canceled ? <Note>This event has been canceled.</Note> : null}
          <View className="flex-row items-center gap-item">
            <HostFace event={event} size={48} />
            <View className="flex-1">
              <Note tone="plain">{event.host}</Note>
            </View>
          </View>
          <Note tone="plain">{event.description}</Note>
          <Note tone="plain">{eventWhen(event)}</Note>
          <Note tone="plain">{event.venue}</Note>
          <Note>{[event.city, event.zip].filter(Boolean).join(", ")}</Note>
          {!event.canceled ? (
            <EventButtons
              event={event}
              comments={event.comments}
              onComment={() => commentBox.current?.focus()}
            />
          ) : null}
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
                label="Add photos and videos"
                kind="quiet"
                onPress={() =>
                  router.push({ pathname: "/events/media/[id]", params: { id: event.id } })
                }
              />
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
          {!event.canceled ? (
            <EventComments
              event={event}
              inputRef={commentBox}
              onCount={(comments) => setEvent((e) => (e ? { ...e, comments } : e))}
            />
          ) : null}
        </>
      )}
    </FormScreen>
  );
}
