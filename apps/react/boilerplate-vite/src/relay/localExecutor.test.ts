import type { RequestParameters } from "relay-runtime";
import { createFetchPipeline } from "relay-runtime-network";
import { describe, expect, it } from "vitest";
import localExecutor from "./localExecutor.js";

function operation(text: string | null): RequestParameters {
  return {
    cacheID: "test",
    id: null,
    metadata: {},
    name: "LocalExecutorTestQuery",
    operationKind: "query",
    text,
  } as RequestParameters;
}

const run = createFetchPipeline({ executor: localExecutor });

describe("localExecutor", () => {
  it("runs the operation against the mock schema", async () => {
    await expect(
      run(
        operation(
          "query LocalExecutorTestQuery($count: Int!) { viewer { name products(first: $count) { totalCount } } }",
        ),
        { count: 1 },
        {},
      ),
    ).resolves.toMatchObject({
      data: { viewer: { name: "Ada Lovelace", products: { totalCount: 6 } } },
    });
  });

  it("rejects an operation without its text", async () => {
    await expect(run(operation(null), {}, {})).rejects.toThrow(
      "persisted queries are not supported",
    );
  });
});
