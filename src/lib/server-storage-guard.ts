/**
 * Some server runtimes expose a `localStorage` object whose methods throw
 * ("LocalStorage is not supported in this context"). Libraries that only check
 * that the object exists then crash every server-rendered page. On the server,
 * hide a storage object that cannot be read; the browser is never touched.
 */
export function hideBrokenServerStorage(): void {
  if (typeof window !== "undefined") return;
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      (globalThis as Record<string, unknown>)[name] &&
        (globalThis as unknown as Record<string, Storage>)[name]?.getItem("probe");
    } catch {
      try {
        Object.defineProperty(globalThis, name, { value: undefined, configurable: true });
      } catch {
        /* not configurable — nothing more we can do */
      }
    }
  }
}
