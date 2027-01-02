export type VideoCover = { uri: string; base64: string };

/** A still from one second into a chosen video and its length, read by the browser. */
export async function videoCover(
  uri: string,
): Promise<{ cover: VideoCover | null; seconds: number | null }> {
  try {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.src = uri;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("unreadable"));
    });
    const seconds = Number.isFinite(video.duration) ? Math.round(video.duration) : null;
    let cover: VideoCover | null = null;
    try {
      video.currentTime = Math.min(1, video.duration / 2);
      await Promise.race([
        new Promise<void>((resolve) => {
          video.onseeked = () => resolve();
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
      if (video.videoWidth && video.videoHeight) {
        const canvas = document.createElement("canvas");
        canvas.width = 360;
        canvas.height = Math.round((360 * video.videoHeight) / video.videoWidth);
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/jpeg", 0.7);
        cover = { uri: data, base64: data.replace(/^data:[^,]*,/, "") };
      }
    } catch {
      // A shot still posts without a cover.
    }
    video.removeAttribute("src");
    video.load();
    return { cover, seconds };
  } catch {
    return { cover: null, seconds: null };
  }
}
