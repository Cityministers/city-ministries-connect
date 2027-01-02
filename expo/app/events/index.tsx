import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { EventCard } from "@/components/EventShelf";
import { SectionList, SectionSearch, type SectionFilter } from "@/components/SectionList";
import { listCommunityEvents } from "@/lib/api.gen";
import { sampleEvents, SHOW_EVENT_SAMPLES, type EventItem } from "@/lib/events";
import { useColumns } from "@/lib/layout";
import { usePagedList } from "@/lib/paged-list";
import { useSectionSearch } from "@/lib/section-search";

const filters: readonly SectionFilter[] = [
  { value: "any", label: "All", hint: "Search events, venues, cities or churches" },
  { value: "church", label: "Church", hint: "Type a church name" },
  { value: "city", label: "City", hint: "Type a city" },
  { value: "zip", label: "ZIP code", hint: "Type a ZIP or postal code" },
];

export default function EventsPage() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const search = useSectionSearch();
  const loadPage = useCallback(
    async (after?: string) => {
      const answer = await listCommunityEvents({
        q: search.q || undefined,
        by: search.q ? search.by : undefined,
        after,
        full: true,
      });
      return { items: answer.events, next: answer.next };
    },
    [search.q, search.by],
  );
  const page = usePagedList<EventItem>(loadPage);
  const samples = SHOW_EVENT_SAMPLES && !search.q ? sampleEvents() : [];
  const items = page.items ? [...page.items, ...samples] : undefined;
  const { columns, width } = useColumns(264);

  return (
    <SectionList
      items={items}
      status={page.status}
      next={page.next}
      loadingMore={page.loadingMore}
      moreFailed={page.moreFailed}
      onRetry={() => void page.refresh()}
      onMore={() => void page.more()}
      columns={columns}
      width={width}
      keyExtractor={(item) => item.id}
      empty={search.q ? `No events match “${search.q}”.` : "No upcoming events yet."}
      error="Events couldn’t load. Check your connection and try again."
      search={
        <SectionSearch
          {...search}
          filters={filters}
          label="Search community events"
          autoFocus={focus === "search"}
          add={{ label: "Post community event", onPress: () => router.push("/events/new") }}
        />
      }
      renderCard={(item, cardWidth) => <EventCard item={item} width={cardWidth} />}
    />
  );
}
