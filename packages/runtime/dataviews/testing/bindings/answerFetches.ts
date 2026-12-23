import { onTestFinished, vi } from "vitest";

/**
 * Answer every `fetch` with one function until the test finishes, so a
 * source is tested against an endpoint without a network or a server.
 *
 * @note Impure: replaces the global fetch until the test finishes.
 */
export default function answerFetches(
  answer: (request: Request) => Response | Promise<Response>,
): void {
  const fetches = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) =>
      answer(new Request(input, init)),
    );
  onTestFinished(() => {
    fetches.mockRestore();
  });
}
