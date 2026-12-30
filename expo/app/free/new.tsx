import { AuthGate } from "@/components/AuthGate";
import { OfferFreeForm } from "@/components/OfferFreeForm";

/** Any member gives something away to everyone nearby, from the home page. */
export default function PostFreeScreen() {
  return <AuthGate>{() => <OfferFreeForm />}</AuthGate>;
}
