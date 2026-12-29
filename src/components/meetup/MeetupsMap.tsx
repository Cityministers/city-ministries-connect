import "maplibre-gl/dist/maplibre-gl.css";
import type { Marker } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { loadMapLib, MAP_STYLE, mapZoom } from "@/lib/free-map";
import type { MyMeetupDTO } from "@/lib/meetups.functions";

/** Dark map with one pin per accepted meetup that has an exact spot. */
export default function MeetupsMap({
  meetups,
  onSelect,
}: {
  meetups: MyMeetupDTO[];
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    void loadMapLib().then((lib) => {
      const first = meetups[0];
      if (cancelled || !el.current || !first) return;
      const map = new lib.Map({
        container: el.current,
        style: MAP_STYLE,
        center: [first.lng!, first.lat!],
        zoom: mapZoom(14),
        dragRotate: false,
        attributionControl: { compact: true },
      });
      map.touchZoomRotate.disableRotation();
      const markers: Marker[] = [];
      const bounds = new lib.LngLatBounds();
      for (const m of meetups) {
        const pos: [number, number] = [m.lng!, m.lat!];
        bounds.extend(pos);
        const pin = document.createElement("button");
        pin.type = "button";
        pin.title = m.otherName;
        pin.setAttribute("aria-label", m.otherName);
        pin.style.cssText =
          "background:none;border:0;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px";
        const dot = document.createElement("span");
        dot.style.cssText =
          "width:24px;height:24px;border-radius:9999px;background:#f2c14e;border:3px solid #1b1726";
        const name = document.createElement("span");
        name.textContent = m.otherName.split(" ")[0] ?? "";
        name.style.cssText =
          "color:#f4ecd8;font-weight:600;font-size:13px;text-shadow:0 1px 3px #000,0 0 2px #000";
        pin.append(dot, name);
        pin.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelect(m.id);
        });
        // The dot's centre, not the label, sits on the meetup spot.
        markers.push(
          new lib.Marker({ element: pin, anchor: "top", offset: [0, -12] }).setLngLat(pos).addTo(map),
        );
      }
      if (meetups.length > 1) map.fitBounds(bounds, { padding: 48, animate: false });
      dispose = () => {
        markers.forEach((m) => m.remove());
        map.remove();
      };
    });
    return () => {
      cancelled = true;
      dispose();
    };
  }, [meetups, onSelect]);
  return <div ref={el} className="h-72 w-full overflow-hidden rounded-2xl ring-1 ring-lemon/35" />;
}
