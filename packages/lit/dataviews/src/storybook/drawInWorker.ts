/**
 * Draw a server's page in a Worker, which has no DOM: Lit's build for a
 * server runs in one as it does in Node. The Worker draws one page and goes.
 * Story-only.
 *
 * @param text - The Worker, as a module imported with `?draw` hands it over.
 * @param name - The page, by its name in that module.
 * @param asked - What stands in place of the page's own: plain values.
 * @returns The page's markup.
 * @throws When the page does not draw.
 * @note Impure: runs a Worker.
 */
export default async function drawInWorker(
  text: string,
  name: string,
  asked: Readonly<Record<string, unknown>>,
): Promise<string> {
  const address = URL.createObjectURL(
    new Blob([text], { type: "text/javascript" }),
  );
  const worker = new Worker(address, { type: "module" });
  try {
    return await new Promise((resolve, reject) => {
      worker.addEventListener("message", ({ data }) => resolve(data));
      worker.addEventListener("error", ({ message }) =>
        reject(new Error(`the page "${name}" was not drawn: ${message}`)),
      );
      worker.postMessage(JSON.stringify({ name, asked }));
    });
  } finally {
    worker.terminate();
    URL.revokeObjectURL(address);
  }
}
