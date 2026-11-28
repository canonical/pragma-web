import { describe, expect, it } from "vitest";
import readStreamUntil from "./readStreamUntil.js";

/** A stream of these chunks, encoded. */
const createReaderOf = (chunks: readonly string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  }).getReader();

describe("readStreamUntil", () => {
  it("reads until the text holds the mark, leaving the rest to read", async () => {
    const reader = createReaderOf(["<a>", "<!--/$-->", "<b>"]);
    expect(await readStreamUntil(reader, "<!--/$-->")).toBe("<a><!--/$-->");
    expect(await readStreamUntil(reader)).toBe("<b>");
  });

  it("reads to the end when the mark never comes", async () => {
    expect(await readStreamUntil(createReaderOf(["<a>"]), "missing")).toBe(
      "<a>",
    );
  });
});
