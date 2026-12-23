// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { DEFAULT_WINDOW, EMPTY_SLICE } from "../../../src/lib/index.js";
import createExampleEndpoint from "./createExampleEndpoint.js";

/** Ask for one page, and hand back what is heard and the way to let go. */
const ask = (
  scenario: "live" | "first-page-only",
  { page = 1, refresh = false } = {},
) => {
  const { source, answerAll } = createExampleEndpoint(scenario);
  const deliver = vi.fn();
  const release = source.execute(
    {
      requestId: "1",
      slice: EMPTY_SLICE,
      window: { ...DEFAULT_WINDOW, page, size: 5 },
      facets: [],
      refresh,
    },
    deliver,
  );
  return { deliver, release, answerAll };
};

describe("createExampleEndpoint", () => {
  it("delivers a page of the example machines once it is answered", async () => {
    const { deliver, answerAll } = ask("live");
    expect(deliver).not.toHaveBeenCalled();
    await answerAll();
    expect(deliver.mock.lastCall?.at(0)).toMatchObject({
      status: "succeeded",
      page: { counts: { matched: { kind: "exact", value: 12 } } },
    });
  });

  it("asks the endpoint once for a refresh", async () => {
    const { deliver, answerAll } = ask("live", { refresh: true });
    await answerAll();
    expect(fetch).toHaveBeenCalledOnce();
    expect(deliver.mock.lastCall?.at(0)).toMatchObject({ status: "succeeded" });
  });

  it("delivers the endpoint's own reason where it fails", async () => {
    const { deliver, answerAll } = ask("first-page-only", { page: 2 });
    await answerAll();
    expect(deliver.mock.lastCall?.at(0)).toMatchObject({
      status: "failed",
      failure: {
        reason: "the machines past the first page are unavailable",
      },
    });
  });

  it("delivers nothing to a request let go", async () => {
    const { deliver, release, answerAll } = ask("live");
    release();
    await answerAll();
    expect(deliver).not.toHaveBeenCalled();
  });
});
