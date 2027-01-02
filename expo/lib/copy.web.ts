/** Puts the words on the clipboard. "copied" when done, "failed" when the browser refuses. */
export async function copyText(text: string): Promise<"copied" | "shared" | "failed"> {
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}
