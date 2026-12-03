/** The units a second is cut into in the file: one that divides evenly by the usual picture rates. */
export const TIMESCALE = 90000;

/** The identity transformation a track and a movie carry, as the format writes it. */
export const IDENTITY_MATRIX = [
  0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000,
] as const;
