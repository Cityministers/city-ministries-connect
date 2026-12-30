import "maplibre-gl/dist/maplibre-gl.css";
import "./city-map.web.css";

import { Church, HandHeart, Heart, LifeBuoy, type LucideIcon } from "lucide-react-native";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { View } from "react-native";

import { kinds, type Kind } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";
import { wayIcons } from "@/lib/ways";

import { mapCenter, type CityMapProps, type Pin } from "./CityMap.shared";

const STYLE = "https://tiles.openfreemap.org/styles/dark";

const kindIcons: Record<Kind, LucideIcon> = {
  ministries: HandHeart,
  needs: LifeBuoy,
  prayers: Heart,
  churches: Church,
};

/** A ministry post shows its own ministry's icon, as on the website; everything else shows its kind. */
function pinIcon(pin: Pin): LucideIcon {
  return (pin.wayId ? wayIcons[pin.wayId] : undefined) ?? kindIcons[pin.kind];
}

function pinElement(pin: Pin): HTMLElement {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", pin.title);
  Object.assign(el.style, {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "10px",
    borderStyle: "solid",
    borderWidth: "2px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.6)",
    cursor: "pointer",
    padding: "0",
  });
  return el;
}

type Slot = { pin: Pin; el: HTMLElement };

/** The same dark city map the website draws, with a square icon pin per post. */
export function CityMap({ pins, selectedId, onSelect }: CityMapProps) {
  const colors = useThemeColors();
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const centered = useRef(false);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [slots, setSlots] = useState<Slot[]>([]);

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
    const next = pins.map((pin) => {
      const el = pinElement(pin);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        select.current(pin);
      });
      const marker = new maplibregl.Marker({ element: el }).setLngLat([pin.lng, pin.lat]).addTo(m);
      return { pin, el, marker };
    });
    setSlots(next.map(({ pin, el }) => ({ pin, el })));
    const center = mapCenter(pins);
    if (center && !centered.current) {
      centered.current = true;
      m.jumpTo({ center: [center.lng, center.lat], zoom: 10 });
    }
    return () => {
      for (const { marker } of next) marker.remove();
    };
  }, [pins]);

  // The chosen pin grows and fills with its colour; the others stay dark with a white icon.
  for (const { pin, el } of slots) {
    const chosen = pin.id === selectedId;
    const size = chosen ? 44 : 36;
    Object.assign(el.style, {
      width: `${size}px`,
      height: `${size}px`,
      borderColor: kinds[pin.kind].tone,
      background: chosen ? kinds[pin.kind].tone : colors.card,
      zIndex: chosen ? "2" : "1",
    });
  }

  return (
    <View style={{ flex: 1 }}>
      <div ref={holder} style={{ width: "100%", height: "100%" }} />
      {slots.map(({ pin, el }) => {
        const Icon = pinIcon(pin);
        const chosen = pin.id === selectedId;
        return createPortal(
          <Icon size={chosen ? 24 : 20} color={chosen ? colors.background : colors.foreground} strokeWidth={2.25} />,
          el,
          pin.id,
        );
      })}
    </View>
  );
}
