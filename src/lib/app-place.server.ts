import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** The country a member's posts belong to: the one on their profile, as the website's forms default to. */
export async function memberCountry(supabase: SupabaseClient<Database>, userId: string): Promise<string> {
  const { data } = await supabase.from("profiles").select("country_code").eq("id", userId).maybeSingle();
  return data?.country_code || "US";
}

/** Where a new post's pin goes. A place that cannot be found leaves the post without a pin, never unposted. */
export async function pinFor(city: string, zip: string, country: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const { geocodePlaces, placeKey } = await import("@/lib/geocode.server");
    const found = await geocodePlaces([{ city, zip, country }]);
    return found.get(placeKey(city, zip, country)) ?? null;
  } catch {
    return null;
  }
}
