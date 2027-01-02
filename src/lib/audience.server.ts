import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { type Audience, audiencePlan } from "@/lib/api-schemas/app-audience";
import { apiError } from "@/lib/api-route";

/** Where the caller's new post goes; a church-only post goes to the Home Church they chose. */
export async function audienceOf(
  supabase: SupabaseClient<Database>,
  userId: string,
  audience: Audience | undefined,
): Promise<{ audience: Audience; churchId: string | null }> {
  let home: string | null = null;
  if (audience === "church") {
    const { data, error } = await supabase
      .from("profiles")
      .select("home_church_id")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw error;
    home = data?.home_church_id ?? null;
  }
  const plan = audiencePlan(audience, home);
  if (!plan) throw apiError(400, "Choose your Home Church first.");
  return plan;
}
