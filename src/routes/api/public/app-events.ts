import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import {
  CommunityEvent,
  EventInput,
  eventHostAllowed,
  localEventTime,
} from "@/lib/api-schemas/app-events";
import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { AreaInput, areaZip } from "@/lib/api-schemas/app-search";

export const Route = createFileRoute("/api/public/app-events")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCommunityEvents",
        public: true,
        input: AreaInput,
        output: z.object({ events: z.array(CommunityEvent) }),
        handler: async ({ input, supabase, userId }) => {
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          let query = supabase
            .from("community_events")
            .select("*, churches!inner(name,owner_id,status,events_approved)")
            .eq("status", "active")
            .eq("churches.status", "active")
            .eq("churches.events_approved", true)
            .gte("starts_at", new Date().toISOString());
          if (hidden) query = query.not("owner_id", "in", hidden);
          const zip = areaZip(input.zip);
          if (zip) query = query.ilike("zip", `${zip}%`);
          const { data, error } = await query.order("starts_at").order("id").limit(20);
          if (error) throw error;
          return {
            events: (data ?? []).map((r) => ({
              id: r.id,
              churchId: r.church_id,
              host: r.churches.name,
              title: r.title,
              description: r.description,
              startsAt: r.starts_at,
              timeZone: r.time_zone,
              venue: r.venue,
              city: r.city,
              zip: r.zip,
              canceled: false,
              mine: r.owner_id === userId,
              canEdit: eventHostAllowed(r.churches, userId ?? ""),
            })),
          };
        },
      }),
      apiPost({
        name: "createCommunityEvent",
        input: EventInput,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: church, error: hostError } = await supabase
            .from("churches")
            .select("owner_id,status,events_approved")
            .eq("id", input.churchId)
            .maybeSingle();
          if (hostError) throw hostError;
          if (!eventHostAllowed(church, userId))
            throw apiError(403, "Your church needs approval before posting events.");
          const startsAt = localEventTime(input.localTime, input.timeZone);
          if (!startsAt || Date.parse(startsAt) <= Date.now())
            throw apiError(400, "Choose a valid future date, time and time zone.");
          const { data, error } = await supabase
            .from("community_events")
            .insert({
              church_id: input.churchId,
              owner_id: userId,
              title: input.title,
              description: input.description,
              starts_at: startsAt,
              time_zone: input.timeZone,
              venue: input.venue,
              city: input.city,
              zip: input.zip,
            })
            .select("id")
            .single();
          if (error) throw error;
          return data;
        },
      }),
      apiPatch({
        name: "editCommunityEvent",
        input: EventInput.extend({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: church } = await supabase
            .from("churches")
            .select("owner_id,status,events_approved")
            .eq("id", input.churchId)
            .maybeSingle();
          if (!eventHostAllowed(church, userId))
            throw apiError(403, "Your church needs approval before posting events.");
          const startsAt = localEventTime(input.localTime, input.timeZone);
          if (!startsAt || Date.parse(startsAt) <= Date.now())
            throw apiError(400, "Choose a valid future date, time and time zone.");
          const { data, error } = await supabase
            .from("community_events")
            .update({
              title: input.title,
              description: input.description,
              starts_at: startsAt,
              time_zone: input.timeZone,
              venue: input.venue,
              city: input.city,
              zip: input.zip,
            })
            .eq("id", input.id)
            .eq("church_id", input.churchId)
            .eq("owner_id", userId)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(403, "Only the hosting church can edit this event.");
          return data;
        },
      }),
      apiDelete({
        name: "cancelCommunityEvent",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("community_events")
            .update({ status: "canceled" })
            .eq("id", input.id)
            .eq("owner_id", userId)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(403, "Only an approved hosting church can cancel this event.");
          return { ok: true };
        },
      }),
    ),
  },
});
