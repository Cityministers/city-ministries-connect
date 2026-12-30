import type { VideoTileProps } from "./VideoTile";

/** In Quick view the browser plays a church's video in place. */
export function VideoTile({ url, label, width, height }: VideoTileProps) {
  return (
    <video
      src={url}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      style={{ width, height, borderRadius: 22, objectFit: "contain", display: "block" }}
    />
  );
}
