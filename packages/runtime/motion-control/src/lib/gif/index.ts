export { default as compressLzw } from "./compressLzw.js";
export {
  BLOCK_SIZE,
  MAX_CODE_BITS,
  MIN_CODE_SIZE,
  PALETTE_SIZE,
} from "./constants.js";
export { default as encodeGif } from "./encodeGif.js";
export { default as mergeStills } from "./mergeStills.js";
export { default as quantizePictures } from "./quantizePictures.js";
export type { IndexedPicture, Picture, Quantized } from "./types.js";
