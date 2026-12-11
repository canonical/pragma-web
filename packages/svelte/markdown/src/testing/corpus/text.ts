/** Read an attribute as a string, or leave it out. */
export default function text(value: unknown): string | undefined {
  return value === undefined ? undefined : String(value);
}
