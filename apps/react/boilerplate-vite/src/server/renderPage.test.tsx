import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import renderPage from "./renderPage.js";

const htmlShell = readFileSync("index.html", "utf-8");

function render(path: string, headers?: HeadersInit): Promise<Response> {
  return renderPage(
    new Request(`http://localhost${path}`, { headers }),
    htmlShell,
  );
}

describe("renderPage", () => {
  // The tests run in jsdom; components tell the server from the browser by
  // `document`, so hide it to render as the server does.
  beforeEach(() => {
    vi.stubGlobal("document", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the catalog with its data and embeds the records", async () => {
    const response = await render("/catalog");
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/text\/html/);
    expect(html).toContain("Vanguard Workstation");
    expect(html).toMatch(/"router":\{"href":"\/catalog","kind":"route"/);
    expect(html).toContain('"relay":{"records":{');
  });

  it("answers a static redirect route with its redirect", async () => {
    const response = await render("/home");

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("/");
  });

  it("answers the redirect a route's warm decides", async () => {
    const response = await render("/account");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?from=%2Faccount");
  });

  it("renders an unknown URL as a 404 page", async () => {
    expect((await render("/nowhere")).status).toBe(404);
  });

  it("renders in the negotiated locale", async () => {
    const html = await (
      await render("/", { "accept-language": "ar-EG,ar;q=0.9" })
    ).text();

    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
  });
});
