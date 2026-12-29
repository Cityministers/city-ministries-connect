/**
 * The free, keyless map every page shares: MapLibre drawing OpenFreeMap's dark style.
 * Loaded in the browser only, on first use.
 */
export type MapLib = typeof import("maplibre-gl");

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark";

/** Earlier zoom values were written for 256px tiles; MapLibre counts one level lower. */
export function mapZoom(zoom: number): number {
  return Math.max(0, zoom - 1);
}

let ready: Promise<MapLib> | undefined;

export function loadMapLib(): Promise<MapLib> {
  ready ??= (async () => {
    const [lib, worker] = await Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    ]);
    lib.setWorkerUrl(worker.default);
    return lib;
  })();
  return ready;
}
