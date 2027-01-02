import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AUDIENCE_ERROR, AudienceChoice, type Audience } from "@/components/AudienceChoice";
import { AuthGate } from "@/components/AuthGate";
import { Action, Field, FormScreen, Heading, Note } from "@/components/Form";
import {
  ApiError,
  createCommunityEvent,
  createProfileEvent,
  editCommunityEvent,
  getCommunityEvent,
  listEventHosts,
  type ListEventHostsOutput,
} from "@/lib/api.gen";
import { useToast } from "@/components/ui/Toast";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";
function EventForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const colors = useThemeColors();
  const toast = useToast();
  const [hosts, setHosts] = useState<ListEventHostsOutput["churches"] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [audience, setAudience] = useState<Audience | null>(null);
  const [form, setForm] = useState({
    churchId: "",
    title: "",
    description: "",
    localTime: "",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    venue: "",
    city: "",
    zip: "",
  });
  useEffect(() => {
    let live = true;
    setFailed(false);
    void (async () => {
      const result = await listEventHosts();
      const event = id ? await getCommunityEvent({ id }) : null;
      if (!live) return;
      setHosts(result.churches);
      if (event) {
        const localTime = new Intl.DateTimeFormat("sv-SE", {
          timeZone: event.timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).format(new Date(event.startsAt));
        setForm({
          churchId: event.churchId,
          title: event.title,
          description: event.description,
          localTime,
          timeZone: event.timeZone,
          venue: event.venue,
          city: event.city,
          zip: event.zip,
        });
      } else {
        const first = result.churches[0];
        if (first) setForm((f) => ({ ...f, churchId: first.id, city: first.city, zip: first.zip }));
      }
    })().catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [id, retry]);
  async function save() {
    setError("");
    if (!id && !personal && !audience) {
      setError(AUDIENCE_ERROR);
      return;
    }
    if (!form.title.trim() || !form.venue.trim() || !form.city.trim() || !form.zip.trim()) {
      setError("Add a title, venue, city and ZIP code.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(form.localTime)) {
      setError("Enter the date and time as YYYY-MM-DD HH:mm, using 24-hour time.");
      return;
    }
    setBusy(true);
    try {
      if (personal) {
        // An event of the member's own: on their profile, never in Community events or on a church page.
        const { churchId: _church, ...own } = form;
        await createProfileEvent(own);
        toast.show({ message: "Posted to your profile only" });
        router.replace("/you");
        return;
      }
      const result = id
        ? await editCommunityEvent({ ...form, id })
        : await createCommunityEvent({
            ...form,
            ...(audience === "church" ? { audience: "church" as const } : { audience: "public" as const }),
          });
      // A new event goes on to its photos and videos; an edited one back to its page.
      router.replace(
        id
          ? { pathname: "/events/[id]", params: { id: result.id } }
          : { pathname: "/events/media/[id]", params: { id: result.id, fresh: "1" } },
      );
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 403
          ? "Only the owner of a church approved for events can post here. You can still put it on your own profile."
          : e instanceof ApiError && e.status === 400
            ? "Check your fields and choose a valid future date, time and time zone."
            : "Your event wasn’t saved. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  // With no approved church, or when the member chooses it, the event is their own.
  const personal = !id && (hosts?.length === 0 || audience === "profile");
  const update = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));
  return (
    <FormScreen>
      <Heading>{id ? "Edit event" : personal ? "Add an event" : "Post community event"}</Heading>
      {failed ? (
        <>
          <Note>We couldn’t load your churches.</Note>
          <Action label="Try again" onPress={() => setRetry((n) => n + 1)} />
        </>
      ) : !hosts ? (
        <View className="gap-item" accessibilityLabel="Loading churches">
          <View className="h-[52px] rounded-control bg-muted" />
          <View className="h-[132px] rounded-control bg-muted" />
        </View>
      ) : hosts.length === 0 && id ? (
        <>
          <Note>
            Only the owner of a church personally approved by City Ministers can post community
            events. Registering a church alone does not grant approval.
          </Note>
          <Action label="Register a church" onPress={() => router.push("/new-church")} />
          <Action
            label="Contact City Ministers"
            kind="quiet"
            onPress={() =>
              router.push({ pathname: "/message/[topic]", params: { topic: "contact" } })
            }
          />
        </>
      ) : (
        <>
          {id ? null : hosts.length === 0 ? (
            <Note>
              This event goes on your own profile. Public and church events are posted by churches
              approved by City Ministers.
            </Note>
          ) : (
            <AudienceChoice
              value={audience}
              onChange={setAudience}
              churchName={hosts.find((h) => h.id === form.churchId)?.name}
            />
          )}
          {personal ? null : <Note>Hosting church</Note>}
          {(personal ? [] : hosts).map((h) => (
            <Pressable
              key={h.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: form.churchId === h.id }}
              onPress={() => setForm((f) => ({ ...f, churchId: h.id, city: h.city, zip: h.zip }))}
              className="min-h-[48px] justify-center rounded-control bg-secondary px-inset active:opacity-80"
            >
              <Text
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 17,
                  color: form.churchId === h.id ? colors.primary : colors.foreground,
                }}
              >
                {h.name}
              </Text>
            </Pressable>
          ))}
          <Field
            label="Event title"
            max={120}
            value={form.title}
            onChangeText={(v) => update("title", v)}
          />
          <Field
            label="Description"
            max={2000}
            multiline
            value={form.description}
            onChangeText={(v) => update("description", v)}
          />
          <Field
            label="Date and time"
            help="YYYY-MM-DD HH:mm (24-hour time)"
            placeholder="2027-01-15 18:00"
            value={form.localTime}
            onChangeText={(v) => update("localTime", v)}
          />
          <Field
            label="Time zone"
            help="For example, America/Los_Angeles"
            value={form.timeZone}
            autoCapitalize="none"
            onChangeText={(v) => update("timeZone", v)}
          />
          <Field
            label="Venue / address"
            max={200}
            value={form.venue}
            onChangeText={(v) => update("venue", v)}
          />
          <Field label="City" max={100} value={form.city} onChangeText={(v) => update("city", v)} />
          <Field
            label="ZIP code"
            max={20}
            value={form.zip}
            onChangeText={(v) => update("zip", v)}
          />
          {error ? <Note tone="error">{error}</Note> : null}
          <Action
            label={id ? "Save event" : personal ? "Add to my profile" : "Publish event"}
            busy={busy}
            onPress={() => void save()}
          />
        </>
      )}
    </FormScreen>
  );
}
export default function NewEvent() {
  return <AuthGate>{() => <EventForm />}</AuthGate>;
}
