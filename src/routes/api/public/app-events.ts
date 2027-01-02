import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import {
  CommunityEvent,
  EventInput,
  localEventTime,
} from "@/lib/api-schemas/app-events";
import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import {
  afterClause,
  AreaInput,
  areaZip,
  nextPage,
  PageInput,
  SearchInput,
  searchClause,
  searchTerm,
} from "@/lib/api-schemas/app-search";

export const Route = createFileRoute("/api/public/app-events")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCommunityEvents",
        public: true,
        input: AreaInput.extend({ ...SearchInput.shape, ...PageInput.shape }),
        output: z.object({ events: z.array(CommunityEvent), next: z.string().nullable().optional() }),
        handler: async ({ input, supabase, userId }) => {
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          let query = supabase
            .from("community_events")
            .select("*, churches!inner(name,owner_id,status,events_approved,avatar_url)")
            .eq("status", "active")
            .eq("churches.status", "active")
            .eq("churches.events_approved", true)
            .gte("starts_at", new Date().toISOString());
          if (hidden) query = query.not("owner_id", "in", hidden);
          const zip = areaZip(input.zip);
          if (zip) query = query.ilike("zip", `${zip}%`);
          const term = searchTerm(input.q);
          if (term) {
            const by = input.by ?? "any";
            // PostgREST cannot put an embedded church's name inside the base table's OR tree.
            // Find the host IDs first, then use the event's own church_id column.
            let hostIds: string[] = [];
            if (by === "any" || by === "church") {
              const hosts = await supabase
                .from("churches")
                .select("id")
                .eq("status", "active")
                .eq("events_approved", true)
                .ilike("name", `%${term}%`)
                .limit(200);
              if (hosts.error) throw hosts.error;
              hostIds = (hosts.data ?? []).map((row) => row.id);
            }
            if (by === "church") {
              if (hostIds.length === 0) return { events: [], next: null };
              query = query.in("church_id", hostIds);
            } else {
              const clause = searchClause(term, by, {
                names: ["title"],
                text: ["description", "venue"],
              });
              query = query.or(
                hostIds.length ? `${clause},church_id.in.(${hostIds.join(",")})` : clause,
              );
            }
          }
          const after = afterClause(input.after, "starts_at", false);
          if (after) query = query.or(after);
          const { data, error } = await query.order("starts_at").order("id").limit(20);
          if (error) throw error;
          const rows = data ?? [];
          const { showEvents } = await import("@/lib/events.server");
          return {
            events: await showEvents(supabase, userId, rows),
            next: nextPage(rows, 20, (row) => row.starts_at),
          };
        },
      }),
      apiPost({
        name: "createCommunityEvent",
        input: EventInput,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { mayHostEvents } = await import("@/lib/events.server");
          if (!(await mayHostEvents(supabase, userId, input.churchId)))
            throw apiError(403, "Your church needs approval before posting events.");
          const startsAt = localEventTime(input.localTime, input.timeZone);
          if (!startsAt || Date.parse(startsAt) <= Date.now())
            throw apiError(400, "Choose a valid future date, time and time zone.");
          const { data, error } = await supabase
            .from("community_events")
            .insert({
              church_id: input.churchId,
              audience: input.audience ?? "public",
              audience_church_id: input.audience === "church" ? input.churchId : null,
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
          const { mayHostEvents } = await import("@/lib/events.server");
          if (!(await mayHostEvents(supabase, userId, input.churchId)))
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
          const { data: event } = await supabase
            .from("community_events")
            .select("church_id")
            .eq("id", input.id)
            .maybeSingle();
          const { mayHostEvents } = await import("@/lib/events.server");
          if (!event || !(await mayHostEvents(supabase, userId, event.church_id)))
            throw apiError(403, "Only an approved hosting church can cancel this event.");
          const { data, error } = await supabase
            .from("community_events")
            .update({ status: "canceled" })
            .eq("id", input.id)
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
