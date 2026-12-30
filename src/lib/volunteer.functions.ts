import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { volunteerAvatarUrl } from "./volunteer-avatar";

const cityInput = z.object({ city: z.string().trim().min(1).max(80) });

/** A city name as an exact, case-insensitive match: wildcards typed into the address bar match nothing extra. */
function cityPattern(city: string) {
  return city.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export type VolunteerBoard = {
  signups: { id: string; displayName: string; city: string; avatarUrl: string | null }[];
  rsvps: { projectId: string; signupId: string }[];
};

/**
 * The public volunteer list for a city: first names and photos, and who is going to which
 * upcoming project. Member ids and postal codes stay on the server.
 */
export const getVolunteerBoard = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => cityInput.parse(d))
  .handler(async ({ data }): Promise<VolunteerBoard> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const pattern = cityPattern(data.city);
    const [{ data: signups }, { data: projects }] = await Promise.all([
      supabaseAdmin
        .from("volunteer_signups")
        .select("id, user_id, display_name, city")
        .ilike("city", pattern)
        .order("created_at")
        .order("id")
        .limit(500),
      supabaseAdmin
        .from("volunteer_projects")
        .select("id")
        .eq("status", "approved")
        .ilike("city", pattern)
        .gte("starts_at", new Date().toISOString())
        .limit(200),
    ]);
    const list = signups ?? [];
    const projectIds = (projects ?? []).map((p) => p.id);
    const userIds = list.map((s) => s.user_id).filter((id): id is string => !!id);

    const [{ data: rsvps }, { data: profiles }] = await Promise.all([
      projectIds.length
        ? supabaseAdmin.from("volunteer_rsvps").select("project_id, signup_id").in("project_id", projectIds).limit(5000)
        : Promise.resolve({ data: [] as { project_id: string; signup_id: string }[] }),
      userIds.length
        ? supabaseAdmin.from("profiles").select("id, avatar_url").in("id", userIds)
        : Promise.resolve({ data: [] as { id: string; avatar_url: string | null }[] }),
    ]);
    const avatarById = new Map((profiles ?? []).map((p) => [p.id, p.avatar_url]));

    return {
      signups: list.map((s) => ({
        id: s.id,
        displayName: s.display_name,
        city: s.city,
        avatarUrl: volunteerAvatarUrl(s.id, s.user_id ? (avatarById.get(s.user_id) ?? null) : null),
      })),
      rsvps: (rsvps ?? []).map((r) => ({ projectId: r.project_id, signupId: r.signup_id })),
    };
  });

/** For signed-in members only: which profile each name on the city's list belongs to. */
export const getVolunteerProfileLinks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => cityInput.parse(d))
  .handler(async ({ data }): Promise<Record<string, string>> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("volunteer_signups")
      .select("id, user_id")
      .ilike("city", cityPattern(data.city))
      .not("user_id", "is", null)
      .limit(500);
    const out: Record<string, string> = {};
    for (const r of rows ?? []) if (r.user_id) out[r.id] = r.user_id;
    return out;
  });
