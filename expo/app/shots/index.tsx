import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { ShotCard } from "@/components/ShotShelf";
import { SectionList, SectionSearch, type SectionFilter } from "@/components/SectionList";
import { listShots } from "@/lib/api.gen";
import { sampleShots, SHOW_SHOT_SAMPLES, type ShotItem } from "@/lib/shots";
import { useColumns } from "@/lib/layout";
import { usePagedList } from "@/lib/paged-list";
import { useSectionSearch } from "@/lib/section-search";

const filters: readonly SectionFilter[] = [
  { value: "any", label: "All", hint: "Search stories, descriptions, cities or ZIP codes" },
  { value: "city", label: "City", hint: "Type a city" },
  { value: "zip", label: "ZIP code", hint: "Type a ZIP or postal code" },
];

export default function StoriesPage() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const search = useSectionSearch();
  const loadPage = useCallback(
    async (after?: string) => {
      const answer = await listShots({
        q: search.q || undefined,
        by: search.q ? search.by : undefined,
        after,
        full: true,
      });
      return { items: answer.shots, next: answer.next };
    },
    [search.q, search.by],
  );
  const page = usePagedList<ShotItem>(loadPage);
  const samples = SHOW_SHOT_SAMPLES && !search.q ? sampleShots() : [];
  const items = page.items ? [...page.items, ...samples] : undefined;
  const { columns, width } = useColumns(100, 10);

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
      empty={search.q ? `No stories match “${search.q}”.` : "No stories yet."}
      error="Stories couldn’t load. Check your connection and try again."
      search={
        <SectionSearch
          {...search}
          filters={filters}
          label="Search stories"
          autoFocus={focus === "search"}
          add={{ label: "Add a story", onPress: () => router.push("/shots/new") }}
        />
      }
      renderCard={(item, cardWidth) => (
        <ShotCard shot={item} width={cardWidth} height={(cardWidth * 200) / 116} />
      )}
    />
  );
}
