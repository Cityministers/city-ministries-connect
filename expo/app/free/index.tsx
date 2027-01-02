import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { FreeCard, SampleFreeCard } from "@/components/FreeShelf";
import { SectionList, SectionSearch, type SectionFilter } from "@/components/SectionList";
import { listFreeItems } from "@/lib/api.gen";
import {
  SAMPLE_FREE_ITEMS,
  SHOW_FREE_SAMPLES,
  type FreeListing,
  type SampleFreeItem,
} from "@/lib/free";
import { useColumns } from "@/lib/layout";
import { usePagedList } from "@/lib/paged-list";
import { useSectionSearch } from "@/lib/section-search";

const filters: readonly SectionFilter[] = [
  { value: "any", label: "All", hint: "Search free items, descriptions, cities or ZIP codes" },
  { value: "city", label: "City", hint: "Type a city" },
  { value: "zip", label: "ZIP code", hint: "Type a ZIP or postal code" },
];

type ListedFree = FreeListing | SampleFreeItem;

export default function FreePage() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const search = useSectionSearch();
  const loadPage = useCallback(
    async (after?: string) => {
      const answer = await listFreeItems({
        q: search.q || undefined,
        by: search.q ? search.by : undefined,
        after,
        full: true,
      });
      return { items: answer.items, next: answer.next };
    },
    [search.q, search.by],
  );
  const page = usePagedList<FreeListing>(loadPage);
  const samples = SHOW_FREE_SAMPLES && !search.q ? SAMPLE_FREE_ITEMS : [];
  const items: readonly ListedFree[] | undefined = page.items
    ? [...page.items, ...samples]
    : undefined;
  const { columns, width } = useColumns(150);

  return (
    <SectionList<ListedFree>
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
      empty={search.q ? `No free items match “${search.q}”.` : "Nothing is being given away yet."}
      error="Free items couldn’t load. Check your connection and try again."
      search={
        <SectionSearch
          {...search}
          filters={filters}
          label="Search free items"
          autoFocus={focus === "search"}
          add={{ label: "Post free item", onPress: () => router.push("/free/new") }}
        />
      }
      renderCard={(item) =>
        "source" in item ? <SampleFreeCard sample={item} /> : <FreeCard item={item} />
      }
    />
  );
}
