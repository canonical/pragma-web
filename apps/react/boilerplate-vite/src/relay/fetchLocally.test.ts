import type { RequestParameters } from "relay-runtime";
import { describe, expect, it } from "vitest";
import fetchLocally from "./fetchLocally.js";

function operation(text: string | null): RequestParameters {
  return {
    cacheID: "test",
    id: null,
    metadata: {},
    name: "FetchLocallyTestQuery",
    operationKind: "query",
    text,
  };
}

describe("fetchLocally", () => {
  it("runs the operation against the mock schema", async () => {
    const response = await fetchLocally(
      operation(
        "query FetchLocallyTestQuery($count: Int!) { viewer { name products(first: $count) { totalCount } } }",
      ),
      { count: 1 },
      {},
    );

    expect(response).toMatchObject({
      data: { viewer: { name: "Ada Lovelace", products: { totalCount: 6 } } },
    });
  });

  it("rejects an operation without its text", async () => {
    await expect(fetchLocally(operation(null), {}, {})).rejects.toThrow(
      "persisted queries are not supported",
    );
  });
});
