import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as FreeMap, Marker } from "maplibre-gl";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { loadMapLib, MAP_STYLE, mapZoom } from "@/lib/free-map";
import { lookupAddress } from "@/lib/geo.functions";
import type { LatLng } from "./MeetupScheduler";

const PORTLAND = { lat: 45.5152, lng: -122.6784 };

/** Small dark map: search an address or drag the pin to the exact spot. */
export default function MeetupPinPicker({
  initialQuery,
  value,
  onChange,
  onDone,
}: {
  initialQuery: string;
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const lookup = useServerFn(lookupAddress);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<FreeMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadMapLib()
      .then((lib) => {
        if (cancelled || !el.current) return;
        const start = value ?? PORTLAND;
        const m = new lib.Map({
          container: el.current,
          style: MAP_STYLE,
          center: [start.lng, start.lat],
          zoom: mapZoom(value ? 17 : 13),
          dragRotate: false,
          attributionControl: { compact: true },
        });
        m.touchZoomRotate.disableRotation();
        map.current = m;
        const pin = new lib.Marker({ draggable: true, color: "#f2c14e" })
          .setLngLat([start.lng, start.lat])
          .addTo(m);
        marker.current = pin;
        pin.on("dragend", () => {
          const pos = pin.getLngLat();
          onChange({ lat: pos.lat, lng: pos.lng });
        });
        m.on("click", (e) => {
          pin.setLngLat(e.lngLat);
          onChange({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        });
        if (!value && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition((p) => {
            const here: [number, number] = [p.coords.longitude, p.coords.latitude];
            m.setCenter(here);
            pin.setLngLat(here);
          });
        }
      })
      .catch(() => setMsg(t("The map could not load.")));
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search() {
    if (query.trim().length < 4) return;
    setBusy(true);
    setMsg(null);
    try {
      const found = await lookup({ data: { query: query.trim() } });
      if (!found) {
        setMsg(t("Couldn't find that address. Try adding the city, or drag the pin."));
        return;
      }
      map.current?.jumpTo({ center: [found.lng, found.lat], zoom: mapZoom(17) });
      marker.current?.setLngLat([found.lng, found.lat]);
      onChange(found);
    } catch {
      setMsg(t("Something went wrong."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void search())}
          placeholder={t("Street address")}
          className="min-w-0 flex-1 rounded-xl bg-ink-soft px-4 py-3 text-base text-sand ring-1 ring-mist/25 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void search()}
          aria-label={t("Search")}
          className="grid size-12 place-items-center rounded-xl bg-lemon text-ink"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Search className="size-5" />}
        </button>
      </div>
      <div ref={el} className="h-64 w-full overflow-hidden rounded-xl ring-1 ring-mist/25" />
      <p className="text-sm text-mist/70">{msg ?? t("Tap the map or drag the pin to the exact spot.")}</p>
      <button
        type="button"
        onClick={() => {
          const pos = marker.current?.getLngLat();
          if (pos) onChange({ lat: pos.lat, lng: pos.lng });
          onDone();
        }}
        className="rounded-xl bg-tone-emerald/25 px-4 py-3 text-lg font-semibold text-sand ring-1 ring-tone-emerald/55"
      >
        {t("Use this spot")}
      </button>
    </div>
  );
}
