/**
 * Eases a progress in and out: slow at both ends, fast in the middle.
 *
 * @param progress - From 0 to 1.
 * @returns The eased progress, from 0 to 1.
 */
export default function easeInOut(progress: number): number {
  return progress < 0.5
    ? 2 * progress * progress
    : 1 - (-2 * progress + 2) ** 2 / 2;
}
