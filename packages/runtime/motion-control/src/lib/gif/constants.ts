/** How many colours a GIF's palette holds. */
export const PALETTE_SIZE = 256;

/** The number of bits a pixel's index takes before compression: eight, for a palette of 256. */
export const MIN_CODE_SIZE = 8;

/** The longest code the format allows, in bits. The table of sequences starts again when it is full. */
export const MAX_CODE_BITS = 12;

/** The most bytes one block of image data may carry. */
export const BLOCK_SIZE = 255;
