import { useEffect, useRef, useState } from "react";

import { findPlace, listChurches } from "@/lib/api.gen";
import type { Church } from "@/lib/feed";

/** A typed US ZIP code, or the start of one (972 covers 97201): what narrows the home page to an area. */
export function zipIn(text: string): string {
  const typed = text.trim();
  return /^\d{3,5}$/.test(typed) ? typed : "";
}

type Found = { q: string; churches: Church[] | undefined; failed: boolean };

/** Churches whose name, city or ZIP code matches what was typed on the home page. */
export function useChurchSearch(q: string) {
  const latest = useRef(0);
  const [found, setFound] = useState<Found>({ q: "", churches: undefined, failed: false });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const ticket = ++latest.current;
    if (!q) return;
    listChurches({ q, by: "any" })
      .then(({ churches }) => {
        if (ticket === latest.current) setFound({ q, churches, failed: false });
      })
      .catch(() => {
        if (ticket === latest.current) setFound({ q, churches: undefined, failed: true });
      });
  }, [q, again]);
  const mine = found.q === q ? found : undefined;
  return {
    churches: q ? mine?.churches : undefined,
    failed: Boolean(q && mine?.failed),
    retry: () => setAgain((n) => n + 1),
  };
}

type Looked = { q: string; place: { lat: number; lng: number } | null; failed: boolean };

/** Where a typed ZIP code, city, or city and country is, so the map can move there. */
export function usePlace(q: string) {
  const latest = useRef(0);
  const [looked, setLooked] = useState<Looked | undefined>(undefined);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const ticket = ++latest.current;
    if (!q) return;
    findPlace({ q })
      .then(({ place }) => {
        if (ticket === latest.current) setLooked({ q, place, failed: false });
      })
      .catch(() => {
        if (ticket === latest.current) setLooked({ q, place: null, failed: true });
      });
  }, [q, again]);
  const mine = q && looked?.q === q ? looked : undefined;
  const status: "idle" | "looking" | "found" | "missing" | "failed" = !q
    ? "idle"
    : !mine
      ? "looking"
      : mine.failed
        ? "failed"
        : mine.place
          ? "found"
          : "missing";
  return { status, place: mine?.place ?? null, retry: () => setAgain((n) => n + 1) };
}
