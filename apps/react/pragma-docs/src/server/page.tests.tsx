// @vitest-environment node

/**
 * The page step with the site's own routes: redirects, statuses and methods
 * as a server answers them. What the browser does with a page is covered by
 * the browser entry's tests.
 */

import { describe, expect, it, vi } from "vitest";
import page from "./page.js";

const html =
  '<!doctype html><html><head><script type="module" src="/entry.js"></script></head><body><div id="root"></div></body></html>';

const answer = (path: string, init?: RequestInit) =>
  page(new Request(`http://localhost${path}`, init), html);

describe("the page step", () => {
  it("redirects a hard request for the account page to the login, as navigation does", async () => {
    const response = await answer("/account");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?from=%2Faccount");
  });

  it("renders the not-found page with a 404, and a malformed address with a 400", async () => {
    const missing = await answer("/nowhere");
    const malformed = await answer("/components/%ZZ");

    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain("Page not found");
    expect(malformed.status).toBe(400);
    expect(await malformed.text()).toContain("Bad request");
  });

  it("embeds the endpoint and no answers when no route fetched anything", async () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "http://graph.test/graphql");
    const body = await (await answer("/login")).text();
    vi.unstubAllEnvs();

    expect(body).toContain(
      '"data":{"graphqlUrl":"http://graph.test/graphql","records":[]}',
    );
  });

  it("answers 405 to a method a page does not take", async () => {
    const response = await answer("/", { method: "DELETE" });

    expect(response.status).toBe(405);
  });
});
