import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export type ChurchDetails = {
  name: string;
  description: string;
  iconId: string;
  avatarPath: string;
  address: string;
  city: string;
  zip: string;
  country: string;
  serviceTimes: string;
  phone: string;
  website: string;
  gallery: { path: string; kind: "image" | "video" }[];
};

/**
 * Registers a church for the signed-in member, on the website and in the phone app alike.
 * Their own church with the same name and postal code is the same church (a retry after a
 * failed address lookup), not a duplicate. Someone else's church never blocks them.
 */
export async function registerChurch(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: ChurchDetails,
): Promise<{ id: string; located: boolean }> {
  const { geocodeChurch } = await import("./geocode.server");
  const { data: mine } = await supabase
    .from("churches")
    .select("id")
    .eq("owner_id", userId)
    .ilike("name", data.name)
    .eq("zip", data.zip)
    .eq("country_code", data.country)
    .limit(1)
    .maybeSingle();
  if (mine) {
    const spot = await geocodeChurch(data.address, data.city, data.zip, data.country);
    await supabase
      .from("churches")
      .update({
        status: "active",
        description: data.description,
        icon_id: data.iconId,
        avatar_url: data.avatarPath || null,
        ...(data.gallery.length > 0 ? { gallery: data.gallery } : {}),
        address: data.address,
        city: data.city,
        zip: data.zip,
        country_code: data.country,
        service_times: data.serviceTimes,
        phone: data.phone,
        website: data.website,
        lat: spot?.lat ?? null,
        lng: spot?.lng ?? null,
      })
      .eq("id", mine.id)
      .eq("owner_id", userId);
    return { id: mine.id, located: Boolean(spot) };
  }
  const { data: row, error } = await supabase
    .from("churches")
    .insert({
      owner_id: userId,
      name: data.name,
      description: data.description,
      icon_id: data.iconId,
      avatar_url: data.avatarPath || null,
      gallery: data.gallery,
      address: data.address,
      city: data.city,
      zip: data.zip,
      country_code: data.country,
      service_times: data.serviceTimes,
      phone: data.phone,
      website: data.website,
      status: "active",
      plan_status: "free",
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  // Churches are real buildings, so we place them on their exact address.
  const point = await geocodeChurch(data.address, data.city, data.zip, data.country);
  if (point) {
    await supabase
      .from("churches")
      .update({ lat: point.lat, lng: point.lng })
      .eq("id", row.id)
      .eq("owner_id", userId);
  }
  return { id: row.id, located: Boolean(point) };
}
