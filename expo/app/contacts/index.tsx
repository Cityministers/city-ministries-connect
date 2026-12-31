import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { ContactFace } from "@/components/ContactFace";
import { Action, Note } from "@/components/Form";
import { SearchField } from "@/components/SearchField";
import { matches } from "@/lib/contact-share";
import { useContacts, type Contact } from "@/lib/contacts";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const SHOWN = 3;

function Row({ contact }: { contact: Contact }) {
  const colors = useThemeColors();
  const extra = contact.gifts.length - SHOWN;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/contacts/[id]", params: { id: contact.id } })}
      accessibilityRole="button"
      accessibilityLabel={[contact.name, contact.profession, ...contact.gifts].filter(Boolean).join(", ")}
      className="min-h-[88px] flex-row items-center gap-item px-margin py-item active:opacity-70"
    >
      <ContactFace url={contact.photoUrl} size={64} />
      <View className="flex-1 gap-inline">
        <Text
          numberOfLines={1}
          style={{ fontFamily: fonts.bodyBold, fontSize: 19, lineHeight: 25, color: colors.foreground }}
        >
          {contact.name}
        </Text>
        {contact.profession ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.primary }}
          >
            {contact.profession}
          </Text>
        ) : null}
        {contact.gifts.length ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}
          >
            {contact.gifts.slice(0, SHOWN).join(" · ") + (extra > 0 ? ` · +${extra}` : "")}
          </Text>
        ) : null}
      </View>
      <SymbolView
        {...symbolProps("chevron.right")}
        size={18}
        tintColor={colors.mutedForeground}
        style={{ width: 18, height: 18 }}
      />
    </Pressable>
  );
}

function Contacts() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { book, failed, reload } = useContacts();
  const [typed, setTyped] = useState("");
  const all = book?.contacts ?? [];
  const found = typed.trim() ? all.filter((contact) => matches(contact, typed)) : all;
  const add = () => router.push("/contacts/edit");

  const header = (
    <View className="gap-item px-margin pb-item">
      <View className="flex-row items-center gap-item">
        <Text
          accessibilityRole="header"
          className="flex-1"
          style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.foreground }}
        >
          Your contacts
        </Text>
        <Pressable
          onPress={add}
          accessibilityRole="button"
          accessibilityLabel="Add a contact"
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
        >
          <SymbolView
            {...symbolProps("plus")}
            size={24}
            tintColor={colors.primaryForeground}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
      </View>
      {all.length > 0 ? (
        <SearchField
          value={typed}
          onChange={setTyped}
          placeholder="Name, profession or gift"
          label="Search your contacts"
        />
      ) : null}
    </View>
  );

  const empty = !book ? (
    failed ? (
      <View className="gap-item px-margin">
        <Note tone="plain">We couldn't load your contacts. Check your connection and try again.</Note>
        <Action label="Try again" kind="quiet" onPress={() => void reload()} />
      </View>
    ) : (
      <View className="gap-item px-margin" accessibilityLabel="Loading">
        {[0, 1, 2].map((i) => (
          <View key={i} className="h-[72px] rounded-control bg-muted" />
        ))}
      </View>
    )
  ) : all.length === 0 ? (
    <View className="gap-item px-margin">
      <Note tone="plain">
        Keep the people you know here, with what they do and the gifts you see in them. Only you can
        see your list.
      </Note>
      <Action label="Add your first contact" onPress={add} />
    </View>
  ) : (
    <View className="px-margin">
      <Note tone="plain">{`No contact matches "${typed.trim()}".`}</Note>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={found}
        keyExtractor={(contact) => contact.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{ ...readable, paddingTop: 20, paddingBottom: insets.bottom + 32 }}
        ItemSeparatorComponent={() => <View className="mx-margin h-hairline bg-border" />}
        renderItem={({ item }) => <Row contact={item} />}
      />
    </KeyboardAvoidingView>
  );
}

/** The member's own contact list, opened from their account page. */
export default function ContactsScreen() {
  return <AuthGate>{() => <Contacts />}</AuthGate>;
}
