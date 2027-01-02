import type { Kind } from "@/lib/kinds";

export type Pin = {
  id: string;
  kind: Kind;
  title: string;
  lat: number;
  lng: number;
  iconId?: string | null;
  /** Who posted it, for the card under the map. Churches and posts made without a name have none. */
  author?: string | null;
  authorPhotoUrl?: string | null;
  personId?: string | null;
  mine?: boolean;
};

export type CityMapProps = {
  pins: Pin[];
  selectedId: string | null;
  onSelect: (pin: Pin) => void;
  /** Where the map looks. Without it the map opens on the middle pin. */
  center?: Place;
  /** Sits inside a scrolling page: one finger scrolls the page, two move the map. */
  embedded?: boolean;
};

export type Place = { lat: number; lng: number };

/** Where a map opens before anyone names their own place. */
export const PORTLAND: Place = { lat: 45.5152, lng: -122.6784 };

/** Where the map opens: the middle pin, so one far-away post never drags the view off the city. */
export function mapCenter(pins: Pin[]): { lat: number; lng: number } | null {
  if (pins.length === 0) return null;
  const mid = (values: number[]) =>
    [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] as number;
  return { lat: mid(pins.map((p) => p.lat)), lng: mid(pins.map((p) => p.lng)) };
}
