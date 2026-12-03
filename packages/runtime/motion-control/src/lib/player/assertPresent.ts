/**
 * Asserts that a value is there.
 *
 * @param value - The value.
 * @param what - What it is, for the message when it is missing.
 * @returns The value, known to be present.
 * @throws When the value is null or undefined.
 */
export default function assertPresent<T>(
  value: T | null | undefined,
  what: string,
): T {
  if (value == null) throw new Error(`motion: ${what} is missing.`);
  return value;
}
