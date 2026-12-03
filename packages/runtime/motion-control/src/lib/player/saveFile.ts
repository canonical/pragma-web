/**
 * Hands the reader a file to save.
 *
 * A page shown inside a sandbox may be forbidden to do this; nothing then happens, and the caller that needs
 * the bytes anyway should take them from where they were made.
 *
 * @param bytes - The content of the file.
 * @param name - The name to suggest.
 * @param type - Its media type, such as `image/gif`.
 * @note Impure: it creates a link in the document, presses it, and removes it.
 */
export default function saveFile(
  bytes: Uint8Array,
  name: string,
  type: string,
): void {
  const address = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(address);
}
