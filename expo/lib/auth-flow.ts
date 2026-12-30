import { router, type Href } from "expo-router";

/** Where a member goes after signing in: back to what they were doing, or their account page. */
export function goNext(next: string | undefined): void {
  // Home is already underneath the sign-in pages: close them rather than open a second home.
  if (next === "/" && router.canDismiss()) return router.dismissAll();
  router.replace((next && next.startsWith("/") ? next : "/you") as Href);
}

export function goSignIn(next?: string): void {
  router.push({ pathname: "/sign-in", params: next ? { next } : {} });
}
