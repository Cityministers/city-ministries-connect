import "maplibre-gl/dist/maplibre-gl.css";
import "./city-map.web.css";

import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { View } from "react-native";

import { kinds } from "@/lib/kinds";
import { palette } from "@/lib/theme";

import { mapCenter, type CityMapProps, type Pin } from "./CityMap.shared";

const STYLE = "https://tiles.openfreemap.org/styles/dark";

function pinElement(pin: Pin, selected: boolean): HTMLElement {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", pin.title);
  const size = selected ? 30 : 22;
  Object.assign(el.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "7px",
    border: `2px solid ${kinds[pin.kind].tone}`,
    background: selected ? kinds[pin.kind].tone : palette.dark.card,
    boxShadow: "0 2px 8px rgba(0,0,0,0.6)",
    cursor: "pointer",
    padding: "0",
  });
  return el;
}

/** The same dark city map the website draws, with a square pin per post. */
export function CityMap({ pins, selectedId, onSelect }: CityMapProps) {
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const centered = useRef(false);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    if (!holder.current) return;
    const m = new maplibregl.Map({
      container: holder.current,
      style: STYLE,
      center: [-122.66, 45.52],
      zoom: 10,
      attributionControl: { compact: true },
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const marker of markers.current) marker.remove();
    markers.current = pins.map((pin) => {
      const el = pinElement(pin, pin.id === selectedId);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        select.current(pin);
      });
      return new maplibregl.Marker({ element: el }).setLngLat([pin.lng, pin.lat]).addTo(m);
    });
    const center = mapCenter(pins);
    if (center && !centered.current) {
      centered.current = true;
      m.jumpTo({ center: [center.lng, center.lat], zoom: 10 });
    }
  }, [pins, selectedId]);

  return (
    <View style={{ flex: 1 }}>
      <div ref={holder} style={{ width: "100%", height: "100%" }} />
    </View>
  );
}
