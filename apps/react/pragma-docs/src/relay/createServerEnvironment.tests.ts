// @vitest-environment node

import { fetchQuery } from "relay-runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { componentProbeVariables } from "#domains/playground";
import componentProbeQueryNode from "#relay/__generated__/ComponentProbeQuery.graphql.js";
import createServerEnvironment from "./createServerEnvironment.js";

const GRAPHQL_URL = "http://graph.test/graphql";

const answer = (payload: unknown, status = 200) =>
  vi.fn<typeof fetch>().mockResolvedValue(Response.json(payload, { status }));

const run = (environment: ReturnType<typeof createServerEnvironment>) =>
  fetchQuery(
    environment.environment,
    componentProbeQueryNode,
    componentProbeVariables(),
  ).toPromise();

describe("createServerEnvironment", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("captures a clean answer, and of it only the data", async () => {
    globalThis.fetch = answer({
      data: { component: null },
      extensions: { cost: 3 },
    });
    const server = createServerEnvironment({ graphqlUrl: GRAPHQL_URL });

    await run(server);

    expect(server.readRecords()).toEqual([
      expect.objectContaining({
        operation: expect.objectContaining({ name: "ComponentProbeQuery" }),
        variables: componentProbeVariables(),
        payload: { data: { component: null } },
      }),
    ]);
  });

  it("fails a partial answer without its upstream text, and captures nothing", async () => {
    globalThis.fetch = answer({
      data: { component: null },
      errors: [{ message: "SECRET_UPSTREAM_ERROR at /srv/graph.ts" }],
    });
    const server = createServerEnvironment({ graphqlUrl: GRAPHQL_URL });

    const failure = await run(server).catch((error: unknown) => error);

    expect(String(failure)).toContain(
      "answered ComponentProbeQuery with errors",
    );
    expect(String(failure)).not.toContain("SECRET_UPSTREAM_ERROR");
    expect(server.readRecords()).toEqual([]);
    expect(server.environment.getStore().getSource().getRecordIDs()).toEqual([
      "client:root",
    ]);
  });

  it("fails an HTTP error with its status alone, and captures nothing", async () => {
    globalThis.fetch = answer({ errors: [{ message: "SECRET" }] }, 502);
    const server = createServerEnvironment({ graphqlUrl: GRAPHQL_URL });

    const failure = await run(server).catch((error: unknown) => error);

    expect(String(failure)).toContain("HTTP 502");
    expect(String(failure)).not.toContain("SECRET");
    expect(server.readRecords()).toEqual([]);
  });
});
