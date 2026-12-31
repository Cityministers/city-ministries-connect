import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { ContactForm } from "@/components/ContactForm";
import { Action, FormScreen, Note } from "@/components/Form";
import { useContacts } from "@/lib/contacts";

function Editor({ id }: { id?: string }) {
  const { book, failed, reload } = useContacts();
  if (!book) {
    return (
      <FormScreen>
        {failed ? (
          <>
            <Note tone="plain">We couldn't load your contacts. Check your connection and try again.</Note>
            <Action label="Try again" kind="quiet" onPress={() => void reload()} />
          </>
        ) : (
          <View className="gap-item" accessibilityLabel="Loading">
            {[0, 1, 2].map((i) => (
              <View key={i} className="h-[56px] rounded-control bg-muted" />
            ))}
          </View>
        )}
      </FormScreen>
    );
  }
  const contact = id ? book.contacts.find((row) => row.id === id) : undefined;
  if (id && !contact) {
    return (
      <FormScreen>
        <Note tone="plain">This contact is no longer in your list.</Note>
      </FormScreen>
    );
  }
  return <ContactForm key={id ?? "new"} contact={contact} giftChoices={book.giftChoices} />;
}

/** Add a contact, or with an id, change one. */
export default function EditContactScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <AuthGate>{() => <Editor id={id} />}</AuthGate>;
}
