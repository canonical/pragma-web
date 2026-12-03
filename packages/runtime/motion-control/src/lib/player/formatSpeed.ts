/**
 * Writes a speed the way the menu shows it: half speed as a fraction, the others as a number, each with a times
 * sign.
 *
 * @param speed - How many times faster than the scene was written: 1 is as written.
 * @returns The speed as text, such as `2×` or `½×`.
 */
export default function formatSpeed(speed: number): string {
  return `${speed === 0.5 ? "½" : speed}×`;
}
