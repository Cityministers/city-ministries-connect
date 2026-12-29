import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as FreeMap, Marker } from "maplibre-gl";
import { loadMapLib, MAP_STYLE, mapZoom, type MapLib } from "@/lib/free-map";
import { placePinSvg } from "@/lib/place-pin";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  /** Pin colour, matching the post's tone. */
  color: string;
  /** Raw SVG markup for the post's icon, drawn white inside the pin. */
  glyph?: string;
  owned?: boolean;
  highlight?: boolean;
  /** "place" pins sit on an exact street address (churches) instead of a post's area. */
  kind?: "post" | "place";
};

export type MapBounds = { north: number; south: number; east: number; west: number };

type Props = {
  points: MapPoint[];
  center: { lat: number; lng: number };
  zoom?: number;
  onSelect: (id: string) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  className?: string;
  label?: string;
};

/**
 * A dark rounded-square badge holding the ministry's own icon in white,
 * ringed in the post's jewel tone — the same pin language as the splash map.
 */
function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === '"' ? "&quot;" : "&apos;",
  );
}

type PinIcon = {
  url: string;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
};

/** A fixed place (church) drawn so its tip rests on the exact address. */
function placeIcon(
  glyph: string | undefined,
  title: string,
  highlight = false,
  phase = 0,
): PinIcon {
  const pin = placePinSvg(
    glyph ?? `<circle cx="11" cy="11" r="7" fill="none"/>`,
    title,
    highlight,
    phase,
  );
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(pin.svg)}`,
    width: pin.width * pin.scale,
    height: pin.height * pin.scale,
    anchorX: pin.anchorX * pin.scale,
    anchorY: pin.anchorY * pin.scale,
  };
}

function pinIcon(
  color: string,
  owned: boolean,
  highlight: boolean,
  glyph: string | undefined,
  title: string,
  phase = 0,
): PinIcon {
  const ring = owned || highlight ? "#e8c45c" : color;
  const stroke = owned || highlight ? 3 : 2;
  const inner =
    glyph ??
    `<circle cx="0" cy="0" r="7" fill="${color}" transform="translate(11,11)"/>`;
  const text = escapeXml(title);
  const pillWidth = Math.max(72, Math.min(232, text.length * 8.4 + 24));
  const svgWidth = Math.max(180, pillWidth + 24);
  const cx = svgWidth / 2;
  const markerScale = 150 / 180; // keep the original 180×90 pin size proportional
  // A soft gold halo marks a post that was just created, breathing between two sizes.
  const glow = highlight
    ? `<circle cx="${cx}" cy="24" r="${phase ? 33 : 27}" fill="none" stroke="#e8c45c" stroke-width="${
        phase ? 5 : 8
      }" stroke-opacity="${phase ? 0.22 : 0.4}" filter="url(#cmGlow)"/>
       <circle cx="${cx}" cy="24" r="${phase ? 26 : 24}" fill="#e8c45c" fill-opacity="0.12"/>`
    : "";
  const defs = highlight
    ? `<defs><filter id="cmGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="104" viewBox="0 -14 ${svgWidth} 104">
    ${defs}
    ${glow}
    <ellipse cx="${cx}" cy="54" rx="8" ry="3" fill="rgba(0,0,0,.45)"/>
    <path d="M${cx} 52 L${cx - 7} 43h14z" fill="${ring}"/>
    <rect x="${cx - 21}" y="3" width="42" height="42" rx="13" fill="#171320" stroke="${ring}" stroke-width="${stroke}"/>
    <g transform="translate(${cx - 11},13)" fill="none" stroke="#ffffff">${inner}</g>
    <rect x="${cx - pillWidth / 2}" y="58" width="${pillWidth}" height="26" rx="13" fill="#171320" fill-opacity="0.92" stroke="${ring}" stroke-opacity="0.5"/>
    <text x="${cx}" y="76" text-anchor="middle" font-family="Karla, system-ui, sans-serif" font-size="14" font-weight="600" fill="#f4f1ea">${text}</text>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    width: svgWidth * markerScale,
    height: 104 * markerScale,
    anchorX: cx * markerScale,
    anchorY: 58 * markerScale,
  };
}


export function LiveMap({
  points,
  center,
  zoom = 12,
  onSelect,
  onBoundsChange,
  className = "",
  label,
}: Props) {
  const { t } = useTranslation();
  const defaultLabel = t("Map of nearby posts");
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<FreeMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; img: HTMLImageElement }>());
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const boundsRef = useRef(onBoundsChange);
  boundsRef.current = onBoundsChange;

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    void loadMapLib()
      .then((lib) => {
        if (cancelled || !hostRef.current || mapRef.current) return;
        const map = new lib.Map({
          container: hostRef.current,
          style: MAP_STYLE,
          center: [center.lng, center.lat],
          zoom: mapZoom(zoom),
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        });
        map.touchZoomRotate.disableRotation();
        libRef.current = lib;
        mapRef.current = map;
        const report = () => {
          if (!boundsRef.current) return;
          const b = map.getBounds();
          boundsRef.current({
            north: b.getNorth(),
            south: b.getSouth(),
            east: b.getEast(),
            west: b.getWest(),
          });
        };
        map.on("load", report);
        map.on("moveend", report);
      })
      .catch((err: unknown) => console.error(err));
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the searched place.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ center: [center.lng, center.lat], zoom: mapZoom(zoom) });
  }, [center.lat, center.lng, zoom]);

  // Breathe the halo on a freshly created post.
  const hasHighlight = points.some((p) => p.highlight);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!hasHighlight) {
      setPhase(0);
      return;
    }
    const t = window.setInterval(() => setPhase((v) => (v ? 0 : 1)), 750);
    return () => window.clearInterval(t);
  }, [hasHighlight]);

  // Reconcile pins.
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      const map = mapRef.current;
      const lib = libRef.current;
      if (!map || !lib) {
        raf = window.setTimeout(sync, 200);
        return;
      }
      const next = new Set(points.map((p) => p.id));
      for (const [id, entry] of markers.current) {
        if (!next.has(id)) {
          entry.marker.remove();
          markers.current.delete(id);
        }
      }
      for (const p of points) {
        const icon =
          p.kind === "place"
            ? placeIcon(p.glyph, p.title, Boolean(p.highlight), phase)
            : pinIcon(
                p.color,
                Boolean(p.owned),
                Boolean(p.highlight),
                p.glyph,
                p.title,
                phase,
              );
        // A highlighted post always sits above its neighbours until it is dismissed.
        // Churches are landmarks, so they stay above ordinary post pins.
        const zIndex = p.highlight
          ? 100000
          : p.kind === "place"
            ? 50000 + Math.round(1000 - p.lat * 10)
            : Math.round(1000 - p.lat * 10);
        let entry = markers.current.get(p.id);
        if (!entry) {
          const el = document.createElement("button");
          el.type = "button";
          el.style.cssText = "background:none;border:0;padding:0;cursor:pointer;line-height:0";
          const img = document.createElement("img");
          img.alt = "";
          img.draggable = false;
          el.appendChild(img);
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            selectRef.current(p.id);
          });
          const marker = new lib.Marker({ element: el, anchor: "top-left" })
            .setLngLat([p.lng, p.lat])
            .addTo(map);
          entry = { marker, img };
          markers.current.set(p.id, entry);
        }
        const el = entry.marker.getElement();
        if (entry.img.src !== icon.url) entry.img.src = icon.url;
        entry.img.width = icon.width;
        entry.img.height = icon.height;
        el.title = p.title;
        el.setAttribute("aria-label", p.title);
        el.style.zIndex = String(zIndex);
        entry.marker.setOffset([-icon.anchorX, -icon.anchorY]);
        entry.marker.setLngLat([p.lng, p.lat]);
      }
    };
    sync();
    return () => window.clearTimeout(raf);
  }, [points, phase]);

  // Tidy up every pin when the map leaves the screen.
  useEffect(() => {
    const live = markers.current;
    return () => {
      for (const entry of live.values()) entry.marker.remove();
      live.clear();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="application"
      aria-label={label ?? defaultLabel}
      className={`overflow-hidden rounded-2xl bg-ink-soft ring-1 ring-mist/15 ${className}`}
    />
  );
}
