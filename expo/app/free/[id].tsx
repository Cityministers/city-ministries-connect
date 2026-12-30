import { useLocalSearchParams } from "expo-router";

import { AuthGate } from "@/components/AuthGate";
import { OfferFreeForm } from "@/components/OfferFreeForm";

/** Offer something in a church's Free section; `id` is the church. */
export default function OfferFreeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <OfferFreeForm churchId={id} />}</AuthGate>;
}
