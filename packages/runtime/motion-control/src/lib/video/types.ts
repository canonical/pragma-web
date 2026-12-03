/** One encoded picture of a video, as an encoder gives it. */
export interface Sample {
  /** The picture's bytes, each unit of the stream prefixed with its length. */
  data: Uint8Array;
  /** Whether the picture can be decoded alone, so a player can start or seek there. */
  key: boolean;
}

/** An encoded H.264 video, ready to be written as a file. */
export interface EncodedVideo {
  /** The width of every picture, in pixels. */
  width: number;
  /** The height of every picture, in pixels. */
  height: number;
  /** Pictures per second; every picture lasts as long. */
  fps: number;
  /** The decoder's configuration record, as the encoder describes the stream. */
  description: Uint8Array;
  /** The pictures, in order. */
  samples: Sample[];
}
