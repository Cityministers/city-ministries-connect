import { ApiError } from "@/lib/api.gen";

/** The sentence the server answered with, when it gave one the member can read. */
export function serverWords(problem: unknown): string {
  if (!(problem instanceof ApiError) || problem.status >= 500) return "";
  const body = problem.body;
  if (body && typeof body === "object") {
    for (const key of ["error", "message"]) {
      const value = (body as Record<string, unknown>)[key];
      if (typeof value === "string" && value.length < 200) return value;
    }
  }
  return "";
}
