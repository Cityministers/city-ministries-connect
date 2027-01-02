import { MESSAGE_MEDIA, ownMessageMedia } from "./api-schemas/app-people";
import { photoType } from "./api-schemas/app-church";

/** Photos and videos sent in messages. Private: only this module reads, writes or signs them. */
export const MESSAGE_BUCKET = "message-media";
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export type MessageMedia = { kind: "photo" | "video"; path: string };

/**
 * Saves a photo in its conversation's folder after the picture check. The caller has already
 * been checked as one of the conversation's two people.
 */
export async function storeMessagePhoto(conversationId: string, base64: string): Promise<MessageMedia> {
  const { apiError } = await import("@/lib/api-route");
  const { bytesOf, requireCleanPhoto } = await import("@/lib/media-scan.server");
  const bytes = bytesOf(base64);
  const type = bytes ? photoType(bytes) : null;
  if (!bytes || !type || bytes.length > MESSAGE_MEDIA.photoBytes)
    throw apiError(400, "That photo couldn't be read. Try another one.");
  await requireCleanPhoto(bytes);
  const path = `${conversationId}/${crypto.randomUUID()}.${EXT[type]}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage.from(MESSAGE_BUCKET).upload(path, bytes, { contentType: type });
  if (error) throw new Error(error.message);
  return { kind: "photo", path };
}

/** A one-time address the phone sends a video to, inside the conversation's folder. */
export async function startMessageVideo(conversationId: string, ending: string) {
  const uploadId = `${crypto.randomUUID()}.${ending}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage
    .from(MESSAGE_BUCKET)
    .createSignedUploadUrl(`${conversationId}/${uploadId}`);
  if (error) throw new Error(error.message);
  return { uploadUrl: data.signedUrl, uploadId };
}

/** A video that really arrived in the conversation's folder and passed the check on its stills. */
export async function acceptMessageVideo(
  conversationId: string,
  uploadId: string,
  frames: string[] | undefined,
): Promise<MessageMedia> {
  const { apiError } = await import("@/lib/api-route");
  const path = `${conversationId}/${uploadId}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: files } = await supabaseAdmin.storage
    .from(MESSAGE_BUCKET)
    .list(conversationId, { search: uploadId, limit: 5 });
  if (!files?.some((f) => f.name === uploadId))
    throw apiError(400, "The video didn't finish uploading. Try again.");
  // One upload is one message: the same file is never attached twice.
  const { data: used } = await supabaseAdmin.from("messages").select("id").eq("media_path", path).limit(1);
  if ((used ?? []).length > 0) throw apiError(409, "That video was already sent.");
  const { framesOf, scanPictures, SCAN_VIDEO_REFUSED } = await import("@/lib/media-scan.server");
  const stills = framesOf(frames);
  const verdict = stills.length > 0 ? await scanPictures(stills) : "unsure";
  if (verdict !== "ok") {
    await supabaseAdmin.storage.from(MESSAGE_BUCKET).remove([path]);
    throw apiError(
      verdict === "refuse" ? 400 : 503,
      verdict === "refuse"
        ? SCAN_VIDEO_REFUSED.replace("posted", "sent")
        : "We couldn't check this video right now. Try again in a minute.",
    );
  }
  return { kind: "video", path };
}

/** Takes a stored file away again when its message could not be sent. */
export async function dropMessageMedia(path: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.storage.from(MESSAGE_BUCKET).remove([path]);
}

/**
 * Short-lived addresses for a conversation's attachments. Only files in that conversation's own
 * folder are signed, and the caller has already read the messages as one of its two people.
 */
export async function signMessageMedia(
  conversationId: string,
  paths: string[],
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const own = [...new Set(paths)].filter((path) => ownMessageMedia(path, conversationId));
  if (own.length === 0) return urls;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(MESSAGE_BUCKET).createSignedUrls(own, 60 * 60);
  for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return urls;
}

/** Every photo and video a member sent, removed with their account. */
export async function removeMessageMediaOf(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (;;) {
    const { data } = await supabaseAdmin
      .from("messages")
      .select("id, media_path")
      .eq("sender_id", userId)
      .not("media_path", "is", null)
      .order("id", { ascending: true })
      .limit(200);
    const rows = data ?? [];
    if (rows.length === 0) return;
    await supabaseAdmin.storage
      .from(MESSAGE_BUCKET)
      .remove(rows.map((r) => r.media_path).filter((p): p is string => Boolean(p)));
    // Cleared here so the next page is new rows; the messages themselves go with the account.
    const { error } = await supabaseAdmin
      .from("messages")
      .delete()
      .in("id", rows.map((r) => r.id));
    if (error) return;
  }
}
