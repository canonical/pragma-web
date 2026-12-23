// @vitest-environment jsdom

import {
  createOperationDescriptor,
  Environment,
  Network,
  RecordSource,
  Store,
} from "relay-runtime";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_WINDOW,
  EMPTY_SLICE,
  type SourceDelivery,
} from "../../../../src/lib/index.js";
import answerFetches from "../../../bindings/answerFetches.js";
import awaitDelivery from "../../../bindings/awaitDelivery.js";
import readFailureReason from "../../../bindings/readFailureReason.js";
import { storyMachines } from "../fixtures.js";
import type { Machine } from "../types.js";
import createGraphQLMachineSource from "./createGraphQLMachineSource.js";

/** The live endpoint's source, over a Relay environment of its own. */
const createSource = () =>
  createGraphQLMachineSource("live", {
    createEnvironment: (fetch) =>
      new Environment({
        network: Network.create(fetch),
        store: new Store(new RecordSource()),
      }),
    createOperation: createOperationDescriptor,
  });

describe("createGraphQLMachineSource", () => {
  it("publishes a partial answer's data rather than failing it", async () => {
    const [machine] = storyMachines;
    if (machine === undefined) {
      throw new Error("the story fixtures hold a machine");
    }
    const { id, name, status, cores, region, owner } = machine;
    answerFetches(() =>
      Response.json({
        data: {
          machines: {
            totalCount: null,
            facets: {},
            pageInfo: { endCursor: null, hasNextPage: false },
            edges: [
              {
                cursor: btoa("0"),
                node: { id, name, status, cores, region, owner },
              },
            ],
          },
        },
        errors: [{ message: "the owners are unavailable", path: ["machines"] }],
      }),
    );
    const delivery = await awaitDelivery(
      createSource(),
      {
        requestId: "partial",
        slice: EMPTY_SLICE,
        window: DEFAULT_WINDOW,
        facets: [],
        refresh: false,
      },
      (
        taken,
      ): taken is Extract<SourceDelivery<Machine>, { status: "succeeded" }> =>
        taken.status === "succeeded",
    );
    const rows = delivery.page.rows;
    expect(rows.map((row) => row.id)).toEqual([id]);
  });

  it("asks the endpoint for every clause of the query, by name", async () => {
    const bodies: unknown[] = [];
    answerFetches(async (request) => {
      bodies.push(await request.json());
      return Response.json({
        data: {
          machines: {
            totalCount: null,
            facets: {},
            pageInfo: { endCursor: null, hasNextPage: false },
            edges: [],
          },
        },
      });
    });
    await awaitDelivery(createSource(), {
      requestId: "every-clause",
      slice: {
        ...EMPTY_SLICE,
        filter: [
          { field: "status", operator: "isAny", operands: ["failed"] },
          { field: "status", operator: "isNone", operands: ["pending"] },
          { field: "cores", operator: "gte", operands: [4] },
          { field: "cores", operator: "lte", operands: [16] },
          { field: "name", operator: "contains", operands: ["web"] },
          { field: "region", operator: "contains", operands: ["eu-"] },
          { field: "owner", operator: "contains", operands: ["ex:"] },
        ],
        search: "ivy",
        sort: [
          { field: "cores", direction: "desc" },
          { field: "name", direction: "asc" },
        ],
      },
      window: DEFAULT_WINDOW,
      facets: [],
      refresh: false,
    });
    expect(bodies.at(0)).toMatchObject({
      operationName: "MachinesQuery",
      variables: {
        after: null,
        where: {
          status: ["failed"],
          statusIsNone: ["pending"],
          coresGte: 4,
          coresLte: 16,
          nameContains: "web",
          regionContains: "eu-",
          ownerContains: "ex:",
          search: "ivy",
        },
        orderBy: [
          { field: "cores", direction: "DESC" },
          { field: "name", direction: "ASC" },
        ],
      },
    });
  });

  it("names the status when a failed answer gives no error", async () => {
    // Status 599 has no standard text, and over HTTP/2 none is given.
    answerFetches(() => Response.json({}, { status: 599 }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered 599",
    );
  });

  it("names the status when a failed answer is not JSON", async () => {
    answerFetches(() => new Response("<html>", { status: 599 }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered 599",
    );
  });

  it("gives a failed answer's status text when it gives no error", async () => {
    answerFetches(() =>
      Response.json({}, { status: 503, statusText: "Service Unavailable" }),
    );
    expect(await readFailureReason(createSource())).toBe("Service Unavailable");
  });

  it("fails an error with no message in a sentence of its own", async () => {
    answerFetches(() => Response.json({ errors: [null] }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered with an error it did not describe",
    );
  });

  it("fails a connection answered as null in the endpoint's own words", async () => {
    answerFetches(() =>
      Response.json({
        data: { machines: null },
        errors: [{ message: "the inventory resolver failed" }],
      }),
    );
    expect(await readFailureReason(createSource())).toBe(
      "the inventory resolver failed",
    );
  });

  it("fails data that holds nothing in a sentence of its own", async () => {
    answerFetches(() => Response.json({ data: {} }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered without data",
    );
  });

  it("fails an answer with no data in a sentence of its own", async () => {
    answerFetches(() => Response.json({ data: null }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered without data",
    );
  });

  it("fails an answer that is not JSON at all", async () => {
    answerFetches(() => new Response("<html>", { status: 200 }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered without a JSON object",
    );
  });

  it("fails JSON that is not an object, a list included", async () => {
    for (const body of ["oops", []]) {
      answerFetches(() => Response.json(body));
      expect(await readFailureReason(createSource())).toBe(
        "the endpoint answered without a JSON object",
      );
    }
  });
});
