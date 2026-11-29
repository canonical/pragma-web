/**
 * Read a stream's text until it holds `until`, or to its end without one.
 *
 * @note Impure: reads from the reader it is given, so a later call reads
 * what follows.
 */
export default async function readStreamUntil(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  until?: string,
): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  while (until === undefined || !text.includes(until)) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text;
}
