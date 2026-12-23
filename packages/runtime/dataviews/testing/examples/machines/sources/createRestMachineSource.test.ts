// @vitest-environment jsdom

import { QueryClient, QueryObserver } from "@tanstack/query-core";
import { describe, expect, it } from "vitest";
import { DEFAULT_WINDOW, EMPTY_SLICE } from "../../../../src/lib/index.js";
import answerFetches from "../../../bindings/answerFetches.js";
import awaitDelivery from "../../../bindings/awaitDelivery.js";
import readFailureReason from "../../../bindings/readFailureReason.js";
import createRestMachineSource from "./createRestMachineSource.js";

/** The live endpoint's source, over a client of its own that never retries. */
const createSource = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createRestMachineSource(
    "live",
    (query) => new QueryObserver(client, query),
  );
};

describe("createRestMachineSource", () => {
  it("names the status when a failed answer gives no reason", async () => {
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

  it("gives a failed answer's status text when it gives no reason", async () => {
    answerFetches(() =>
      Response.json({}, { status: 503, statusText: "Service Unavailable" }),
    );
    expect(await readFailureReason(createSource())).toBe("Service Unavailable");
  });

  it("fails an answer that holds no machines rather than showing none", async () => {
    answerFetches(() => Response.json({ matched: 1 }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered without machines",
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

  it("fails machines that are not a list", async () => {
    answerFetches(() => Response.json({ items: {} }));
    expect(await readFailureReason(createSource())).toBe(
      "the endpoint answered without machines",
    );
  });

  it("reads the answer's facets, leaving out any of another shape", async () => {
    answerFetches(() =>
      Response.json({
        items: [],
        matched: 0,
        total: 12,
        facets: {
          cores: { kind: "range", min: 1, max: 8 },
          status: {
            kind: "values",
            values: [
              { value: "failed", count: { kind: "exact", value: 3 } },
              { value: true, count: { kind: "at-least", value: 1 } },
              { value: "running", count: { kind: "unknown" } },
              { value: "pending", count: { kind: "exact" } },
              { value: "x", count: { kind: "other" } },
              { value: "y", count: null },
              { value: {}, count: { kind: "exact", value: 1 } },
              { count: { kind: "exact", value: 1 } },
              null,
            ],
          },
          region: "not a facet",
          owner: { min: 1 },
          name: { kind: "values", values: "none" },
          note: { kind: "range", min: "a", max: 1 },
          id: { kind: "other" },
        },
      }),
    );
    const delivery = await awaitDelivery(createSource(), {
      requestId: "facets",
      slice: EMPTY_SLICE,
      window: DEFAULT_WINDOW,
      facets: ["status", "cores"],
      refresh: false,
    });
    expect(delivery).toMatchObject({
      status: "succeeded",
      page: {
        facets: {
          cores: { kind: "range", min: 1, max: 8 },
          status: {
            kind: "values",
            values: [
              { value: "failed", count: { kind: "exact", value: 3 } },
              { value: true, count: { kind: "at-least", value: 1 } },
              { value: "running", count: { kind: "unknown" } },
            ],
          },
        },
      },
    });
  });

  it("reads no facets from an answer whose facets are not an object", async () => {
    answerFetches(() => Response.json({ items: [], facets: "none" }));
    const delivery = await awaitDelivery(createSource(), {
      requestId: "no-facets",
      slice: EMPTY_SLICE,
      window: DEFAULT_WINDOW,
      facets: [],
      refresh: false,
    });
    expect(delivery).toMatchObject({ status: "succeeded" });
  });

  it("gives a failed answer's own reason", async () => {
    answerFetches(() =>
      Response.json({ reason: "the fleet is resting" }, { status: 503 }),
    );
    expect(await readFailureReason(createSource())).toBe(
      "the fleet is resting",
    );
  });

  it("reads no facets from an answer that carries none", async () => {
    answerFetches(() => Response.json({ items: [] }));
    const delivery = await awaitDelivery(createSource(), {
      requestId: "facetless",
      slice: EMPTY_SLICE,
      window: DEFAULT_WINDOW,
      facets: [],
      refresh: false,
    });
    expect(delivery).toMatchObject({ status: "succeeded" });
  });

  it("reads the answer's machines, leaving out any of another shape", async () => {
    const machine = {
      id: "m-01",
      name: "alder.example.com",
      status: "running",
      region: "eu-west-1",
      cores: 4,
      owner: "ex:ana",
      note: "Nominal.",
    };
    answerFetches(() =>
      Response.json({
        items: [
          machine,
          null,
          "m-02",
          { ...machine, id: "m-03", cores: "8" },
          { ...machine, id: "m-04", status: "lost" },
        ],
      }),
    );
    const delivery = await awaitDelivery(createSource(), {
      requestId: "mixed",
      slice: EMPTY_SLICE,
      window: DEFAULT_WINDOW,
      facets: [],
      refresh: false,
    });
    expect(delivery).toMatchObject({
      status: "succeeded",
      page: { rows: [machine] },
    });
  });
});
