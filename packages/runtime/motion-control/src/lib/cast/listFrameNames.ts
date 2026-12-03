/**
 * Lists the names frames answer to, from a catalogue read from a file.
 *
 * @param catalogue - A list of names, or of objects with an `id` and perhaps a `code`.
 * @returns Every name: each string, and each object's id and code.
 */
export default function listFrameNames(catalogue: unknown): string[] {
  if (!Array.isArray(catalogue)) return [];
  return catalogue.flatMap((entry) => {
    if (typeof entry === "string") return [entry];
    if (typeof entry !== "object" || entry === null) return [];
    const { id, code } = entry as { id?: unknown; code?: unknown };
    return [id, code].filter(
      (name): name is string => typeof name === "string" && name !== "",
    );
  });
}
