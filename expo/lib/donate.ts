import { useToast } from "@/components/ui/Toast";

/**
 * Giving is not open yet: the Donate buttons only say so. When the ways to give are chosen,
 * open them from here so the menu and the home page change together.
 */
export function useDonate() {
  const toast = useToast();
  return () => toast.show({ message: "Donations are coming soon", symbol: "heart" });
}
