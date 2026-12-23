// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import answerFetches from "../../../bindings/answerFetches.js";
import createDeferred from "../../../createDeferred.js";
import type { Deferred } from "../../../types.js";
import answerBehind from "./answerBehind.js";
import { MACHINES_QUERY_TEXT } from "./constants.js";

/** What the endpoints saw, in order: each request's start and its answer. */
const received: unknown[] = [];

/** The next REST request to arrive hands over the gate holding its answer. */
let arrival = createDeferred<Deferred<void>>();

beforeEach(() => {
  received.splice(0);
  answerFetches(async (request) => {
    if (request.method === "POST") {
      received.push(request.headers.get("content-type"), await request.json());
      return Response.json({ data: null });
    }
    received.push(`GET ${new URL(request.url).search}`);
    const gate = createDeferred<void>();
    const arrived = arrival;
    arrival = createDeferred();
    arrived.resolve(gate);
    await gate.promise;
    received.push("answered");
    return Response.json({ items: [] });
  });
});

describe("answerBehind", () => {
  it("asks the live REST endpoint for one record, then again once answered", async () => {
    const arrived = arrival.promise;
    const answered = answerBehind("rest");
    const first = await arrived;
    expect(received).toEqual(["GET ?size=1"]);
    first.resolve();
    const second = await arrival.promise;
    expect(received).toEqual(["GET ?size=1", "answered", "GET ?size=1"]);
    second.resolve();
    await answered;
    expect(received).toEqual([
      "GET ?size=1",
      "answered",
      "GET ?size=1",
      "answered",
    ]);
  });

  it("asks the live GraphQL endpoint for one machine, twice", async () => {
    await answerBehind("graphql");
    const body = {
      query: MACHINES_QUERY_TEXT,
      operationName: "MachinesQuery",
      variables: { first: 1 },
    };
    expect(received).toEqual([
      "application/json",
      body,
      "application/json",
      body,
    ]);
  });
});
