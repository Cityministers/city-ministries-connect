import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { MinisterCard } from "@/components/MinisterShelf";
import { SectionList, SectionSearch, type SectionFilter } from "@/components/SectionList";
import { listMinisters } from "@/lib/api.gen";
import { SAMPLE_MINISTERS, SHOW_MINISTER_SAMPLES, type Minister } from "@/lib/ministers";
import { useColumns } from "@/lib/layout";
import { usePagedList } from "@/lib/paged-list";
import { useSectionSearch } from "@/lib/section-search";

const filters: readonly SectionFilter[] = [
  { value: "any", label: "All", hint: "Search names, ministries, cities or ZIP codes" },
  { value: "name", label: "Name", hint: "Type a person's name" },
  { value: "ministry", label: "Ministry", hint: "Type a ministry or service" },
  { value: "city", label: "City", hint: "Type a city" },
  { value: "zip", label: "ZIP code", hint: "Type a ZIP or postal code" },
];

export default function MinistersPage() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const search = useSectionSearch();
  const loadPage = useCallback(
    async (after?: string) => {
      const answer = await listMinisters({
        q: search.q || undefined,
        by: search.q ? search.by : undefined,
        after,
        full: true,
      });
      return { items: answer.people, next: answer.next };
    },
    [search.q, search.by],
  );
  const page = usePagedList<Minister>(loadPage);
  const samples = SHOW_MINISTER_SAMPLES && !search.q ? SAMPLE_MINISTERS : [];
  const items = page.items ? [...page.items, ...samples] : undefined;
  const { columns, width } = useColumns(164);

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
      empty={search.q ? `No people match “${search.q}”.` : "Nobody is offering to serve yet."}
      error="People offering to serve couldn’t load. Check your connection and try again."
      search={
        <SectionSearch
          {...search}
          filters={filters}
          label="Search people offering to serve"
          autoFocus={focus === "search"}
          add={{ label: "Start Ministering", onPress: () => router.push({ pathname: "/new/[kind]", params: { kind: "ministry" } }) }}
        />
      }
      renderCard={(item) => <MinisterCard person={item} />}
    />
  );
}
