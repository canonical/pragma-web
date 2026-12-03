/** The sizes a slide is offered at first, by name; any other can be typed in. */
export const SLIDE_SIZES = [
  { name: "4K 16:10", width: 3840, height: 2400 },
  { name: "4K 16:9", width: 3840, height: 2160 },
  { name: "1080p 16:9", width: 1920, height: 1080 },
  { name: "1080p 16:10", width: 1920, height: 1200 },
  { name: "Square", width: 2160, height: 2160 },
] as const;

/** Pictures per second when the reader asks for none: smooth for a video, small for a GIF. */
export const DEFAULT_FPS = { mp4: 30, gif: 10 } as const;
