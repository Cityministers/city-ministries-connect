import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { ContactFace } from "@/components/ContactFace";
import { Action, Heading, Note, TextLink } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { removeContact } from "@/lib/api.gen";
import { dialable } from "@/lib/contact-share";
import { dropContact, shareContact, textInvite, useContacts } from "@/lib/contacts";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

function ContactPage({ id }: { id: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { book, failed, reload } = useContacts();
  const [asking, setAsking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const contact = book?.contacts.find((row) => row.id === id);
  const label = { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground } as const;

  async function remove() {
    if (!contact) return;
    setRemoving(true);
    try {
      await removeContact({ id: contact.id });
      dropContact(contact.id);
      toast.show({ message: `${contact.name} removed from your contacts` });
      router.back();
    } catch {
      setRemoving(false);
      toast.show({ message: "We couldn't remove this contact. Try again." });
    }
  }

  const sorry = () =>
    toast.show({ message: "We couldn't open that on this device." });

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 20 }}
    >
      {!contact ? (
        failed ? (
          <>
            <Note tone="plain">We couldn't load this contact. Check your connection and try again.</Note>
            <Action label="Try again" kind="quiet" onPress={() => void reload()} />
          </>
        ) : book ? (
          <Note tone="plain">This contact is no longer in your list.</Note>
        ) : (
          <View className="gap-item" accessibilityLabel="Loading">
            <View className="h-[120px] w-[120px] rounded-control bg-muted" />
            <View className="h-[40px] rounded-control bg-muted" />
            <View className="h-[56px] rounded-control bg-muted" />
          </View>
        )
      ) : (
        <>
          <View className="flex-row items-center gap-inset">
            <ContactFace url={contact.photoUrl} size={120} enlarge />
            <View className="flex-1 gap-inline">
              <Heading>{contact.name}</Heading>
              {contact.profession ? (
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 24, color: colors.primary }}>
                  {contact.profession}
                </Text>
              ) : null}
            </View>
          </View>

          {contact.gifts.length ? (
            <View className="gap-stack">
              <Text style={label}>Gifts</Text>
              <View className="flex-row flex-wrap gap-stack">
                {contact.gifts.map((gift) => (
                  <View key={gift} className="min-h-[36px] justify-center rounded-control bg-secondary px-item">
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 21, color: colors.foreground }}>
                      {gift}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View className="gap-item">
            <Action
              label="Text an invite"
              onPress={() =>
                void textInvite(contact, book?.inviteUrl ?? "").then((ok) => (ok ? undefined : sorry()))
              }
            />
            <Note>
              {contact.phone
                ? "Opens your Messages to this contact with the City Ministers link already typed in. Nothing is sent until you press send."
                : "Opens your Messages with the City Ministers link already typed in. You choose who gets it."}
            </Note>
            <Action
              label="Share this contact"
              kind="quiet"
              onPress={() => void shareContact(contact).then((ok) => (ok ? undefined : sorry()))}
            />
          </View>

          {contact.phone || contact.email ? (
            <View className="gap-inline">
              {contact.phone ? (
                <TextLink
                  label={`Call ${contact.phone}`}
                  onPress={() => void Linking.openURL(`tel:${dialable(contact.phone)}`).catch(sorry)}
                />
              ) : null}
              {contact.email ? (
                <TextLink
                  label={`Email ${contact.email}`}
                  onPress={() => void Linking.openURL(`mailto:${contact.email}`).catch(sorry)}
                />
              ) : null}
            </View>
          ) : null}

          <View className="gap-stack">
            <Text style={label}>Notes</Text>
            {contact.notes ? (
              <Text style={{ fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: colors.foreground }}>
                {contact.notes}
              </Text>
            ) : (
              <Note>No notes yet. Choose Edit to add some. Only you can see them.</Note>
            )}
          </View>

          {asking ? (
            <View className="gap-stack rounded-control bg-card p-inset">
              <Note tone="plain">{`Remove ${contact.name} from your contacts? This can't be undone.`}</Note>
              <View className="flex-row gap-item">
                <View className="flex-1">
                  <Action label="Remove" kind="danger" busy={removing} onPress={() => void remove()} />
                </View>
                <View className="flex-1">
                  <Action label="Keep" kind="quiet" disabled={removing} onPress={() => setAsking(false)} />
                </View>
              </View>
            </View>
          ) : (
            <View className="flex-row gap-group">
              <TextLink
                label="Edit"
                onPress={() => router.push({ pathname: "/contacts/edit", params: { id: contact.id } })}
              />
              <TextLink label="Remove contact" onPress={() => setAsking(true)} />
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

export default function ContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <ContactPage id={id} />}</AuthGate>;
}
