import type { AutolinkPiece } from "./types.js";

/**
 * Add a piece to a list, merging it into the last one when both are plain
 * text, as GFM's tree builder merges the text around what it replaces.
 *
 * @note Changes the list it is given, which its caller is building.
 */
export default function addPiece(
  pieces: AutolinkPiece[],
  piece: AutolinkPiece,
): void {
  const last = pieces.at(-1);
  if (
    last !== undefined &&
    last.href === undefined &&
    piece.href === undefined
  ) {
    pieces[pieces.length - 1] = { text: last.text + piece.text };
  } else if (piece.text !== "" || piece.href !== undefined) {
    pieces.push(piece);
  }
}
