/**
 * Takes the part of a progress that falls between two moments.
 *
 * @param progress - The progress of the whole.
 * @param from - Where the part begins.
 * @param to - Where the part ends.
 * @returns 0 before the part, 1 after it, and its own progress in between.
 */
export default function takeSpan(
  progress: number,
  from: number,
  to: number,
): number {
  return Math.max(0, Math.min(1, (progress - from) / (to - from)));
}
