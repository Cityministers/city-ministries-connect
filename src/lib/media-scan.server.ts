import { photoType } from "@/lib/api-schemas/app-church";

/** What the check says about pictures: fine to show, not allowed, or it could not tell. */
export type ScanVerdict = "ok" | "refuse" | "unsure";

export const SCAN_REFUSED = "This picture can't be posted here. Choose a different one.";
export const SCAN_VIDEO_REFUSED = "This video can't be posted here. Choose a different one.";
export const SCAN_UNSURE = "We couldn't check this picture right now. Try again in a minute.";

const RULES =
  "You check pictures for a church community app used by families and children. " +
  'Answer "refuse" when any picture shows nudity, sexual content, graphic violence, gore, weapons pointed at people, self-harm, or hateful symbols. ' +
  'Answer "ok" for everyday pictures: people fully dressed, objects, furniture, food, buildings, events, religious art including classical paintings of biblical scenes. ' +
  'Answer "unsure" only when a picture cannot be made out at all.';

function toBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

/** Reads base64 into bytes; null when it is not base64. */
export function bytesOf(base64: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/**
 * Looks at pictures for nudity and violence before they are shown to anyone. Anything that is
 * not a picture, and any failure of the check itself, is "unsure": callers never show those.
 */
export async function scanPictures(pictures: Uint8Array[]): Promise<ScanVerdict> {
  if (pictures.length === 0) return "unsure";
  const images: { type: "input_image"; image_url: string; detail: "low" }[] = [];
  for (const bytes of pictures) {
    const type = photoType(bytes);
    if (!type) return "unsure";
    images.push({ type: "input_image", image_url: `data:${type};base64,${toBase64(bytes)}`, detail: "low" });
  }
  const { GatewayError, streamResponse } = await import("@lovable.dev/ai-gateway");
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: RULES,
      input: [{ role: "user", content: [{ type: "input_text", text: "Check these pictures." }, ...images] }],
      text: {
        format: {
          type: "json_schema",
          name: "verdict",
          strict: true,
          schema: {
            type: "object",
            properties: { verdict: { type: "string", enum: ["ok", "refuse", "unsure"] } },
            required: ["verdict"],
            additionalProperties: false,
          },
        },
      },
    });
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.completed") completed = true;
    }
    if (!completed) return "unsure";
    const verdict: unknown = (JSON.parse(text) as { verdict?: unknown }).verdict;
    return verdict === "ok" || verdict === "refuse" ? verdict : "unsure";
  } catch (error) {
    // The service itself refusing to look at a picture is an answer.
    if (error instanceof GatewayError && error.remote?.code === "content_filter") return "refuse";
    console.error("media scan failed", error instanceof Error ? error.name : "unknown");
    return "unsure";
  }
}

/** Throws the right refusal for a photo that may not be shown; returns when it may. */
export async function requireCleanPhoto(bytes: Uint8Array): Promise<void> {
  const verdict = await scanPictures([bytes]);
  if (verdict === "ok") return;
  const { apiError } = await import("@/lib/api-route");
  throw apiError(verdict === "refuse" ? 400 : 503, verdict === "refuse" ? SCAN_REFUSED : SCAN_UNSURE);
}

/** Stills the phone took from a video, as bytes; anything unreadable is left out. */
export function framesOf(frames: string[] | undefined): Uint8Array[] {
  return (frames ?? []).map(bytesOf).filter((b): b is Uint8Array => Boolean(b && photoType(b)));
}

/**
 * A profile picture the website already put in the member's own folder: checked before it is
 * saved on their profile, and removed when it may not be shown.
 */
export async function requireCleanAvatar(userId: string, path: string): Promise<void> {
  const { ownAvatarPath } = await import("@/lib/api-schemas/app-ministers");
  if (/^https?:\/\//.test(path)) return;
  if (!ownAvatarPath(userId, path)) throw new Error("That picture could not be used.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from("ministry-avatars").download(path);
  const verdict = data ? await scanPictures([new Uint8Array(await data.arrayBuffer())]) : "unsure";
  if (verdict === "ok") return;
  if (verdict === "refuse") await supabaseAdmin.storage.from("ministry-avatars").remove([path]);
  throw new Error(verdict === "refuse" ? SCAN_REFUSED : SCAN_UNSURE);
}
