/** One picture of a recording: its pixels as red, green, blue and alpha bytes, and how long it stays. */
export interface Picture {
  /** Four bytes per pixel, row by row from the top. */
  rgba: Uint8ClampedArray | Uint8Array;
  /** How long the picture stays, in milliseconds. */
  delay: number;
}

/** A picture after its colours were reduced: one palette index per pixel. */
export interface IndexedPicture {
  /** One byte per pixel, row by row from the top: the index of its colour in the palette. */
  indices: Uint8Array;
  /** How long the picture stays, in milliseconds. */
  delay: number;
}

/** Pictures that share one palette. */
export interface Quantized {
  /** 256 colours, three bytes each: red, green, blue. */
  palette: Uint8Array;
  /** The pictures, each as indices into the palette. */
  pictures: IndexedPicture[];
}
