import type { Picture } from "./types.js";

const isSame = (one: Picture["rgba"], other: Picture["rgba"]): boolean => {
  if (one.length !== other.length) return false;
  for (let at = 0; at < one.length; at += 1) {
    if (one[at] !== other[at]) return false;
  }
  return true;
};

/**
 * Merges pictures that follow each other and show the same thing into one that stays longer.
 *
 * A clip holds each frame for a second or more, so most of a recording is the same picture again and again;
 * merged, the file carries each still once.
 *
 * @param pictures - The pictures, in order.
 * @returns The pictures with each run of identical ones made one, its delay the sum of theirs.
 */
export default function mergeStills(pictures: Picture[]): Picture[] {
  const merged: Picture[] = [];
  for (const picture of pictures) {
    const last = merged.at(-1);
    if (last !== undefined && isSame(last.rgba, picture.rgba)) {
      last.delay += picture.delay;
    } else {
      merged.push({ rgba: picture.rgba, delay: picture.delay });
    }
  }
  return merged;
}
