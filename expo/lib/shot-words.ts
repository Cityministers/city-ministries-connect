/** What kind of shot it is, in words; anything this copy of the app does not know is plainly a shot. */
export function shotKind(kind: string): string {
  return kind === "tour" ? "Neighborhood tour" : kind === "concern" ? "Community concern" : "Story";
}

/** A length in seconds as minutes and seconds, such as 1:24. */
export function shotLength(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Why a chosen video cannot be a shot, or "" when its length is fine. */
export function lengthProblem(
  seconds: number | null,
  limits: { min: number; max: number },
): string {
  if (seconds == null) return "We couldn't read how long that video is. Choose a different one.";
  if (seconds < limits.min || seconds > limits.max)
    return `Choose a video between ${limits.min / 60} and ${limits.max / 60} minutes long. That one is ${shotLength(seconds)}.`;
  return "";
}
