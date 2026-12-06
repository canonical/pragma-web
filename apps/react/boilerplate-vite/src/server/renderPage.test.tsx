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
  // The tests run in jsdom; hide `document` and `window`, which components
  // tell the server from the browser by, to render as the server does.
  beforeEach(() => {
    vi.stubGlobal("document", undefined);
    vi.stubGlobal("window", undefined);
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
    expect(html).not.toContain("<!--$!-->");
    expect(html).toMatch(/"router":\{"href":"\/catalog","kind":"route"/);
    expect(html).toContain('"relay":{"records":[{');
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

  it("renders a path with malformed percent-encoding as a 400 page", async () => {
    expect((await render("/guides/%E0%A4%A")).status).toBe(400);
  });

  it("embeds records holding </script> without closing the data script", async () => {
    const hostile = "</script><script>alert(1)</script>";
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: {
            viewer: {
              name: hostile,
              products: {
                totalCount: 0,
                pageInfo: { hasNextPage: false },
                edges: [],
              },
            },
          },
        }),
      ),
    );

    const html = await (await render("/catalog")).text();
    const data = html.slice(html.indexOf("__INITIAL_DATA__"));

    expect(data).not.toContain(hostile);
    expect(data).toContain("\\u003c/script>\\u003cscript>alert(1)");
    vi.unstubAllEnvs();
  });

  it("embeds no record and no error text for a failed answer", async () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { errors: [{ message: "upstream exploded" }] },
          { status: 500 },
        ),
      ),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const html = await (await render("/catalog")).text();
    const data = html.slice(html.indexOf("__INITIAL_DATA__"));

    expect(data).toContain('"relay":{"records":[]}');
    expect(data).not.toContain("upstream exploded");
    warn.mockRestore();
    vi.unstubAllEnvs();
  });

  it("renders the loading state, with no record and no error text, for an answer with data and errors", async () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: { viewer: null },
          errors: [{ message: "SECRET_UPSTREAM_ERROR at db.internal:5432" }],
        }),
      ),
    );
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const html = await (await render("/catalog")).text();

    expect(html).not.toContain("SECRET_UPSTREAM_ERROR");
    expect(html).toContain("<p>Loading catalog…</p>");
    expect(html).not.toContain("<!--$!-->");
    expect(html.slice(html.indexOf("__INITIAL_DATA__"))).toContain(
      '"relay":{"records":[]}',
    );
    expect(error).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      "Data for /catalog failed; rendering without it.",
      expect.objectContaining({
        message: "The GraphQL endpoint answered ProductListQuery with errors",
      }),
    );
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("embeds an answer's data but not its extensions", async () => {
    const { executeLocalOperation } = await import("../relay/schema.js");
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const { query, variables } = JSON.parse(String(init.body));
        return Response.json({
          ...(await executeLocalOperation({ text: query, variables })),
          extensions: { tracing: { host: "SECRET_INTERNAL_HOST" } },
        });
      }),
    );

    const html = await (await render("/catalog")).text();

    expect(html).toContain("Vanguard Workstation");
    expect(html).not.toContain("SECRET_INTERNAL_HOST");
    expect(html).not.toContain('"extensions"');
    vi.unstubAllEnvs();
  });

  it("logs a failed fetch and still renders the page", async () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("down", { status: 503 })),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await render("/catalog");

    expect(response.status).toBe(200);
    expect(warn).toHaveBeenCalledWith(
      "Data for /catalog failed; rendering without it.",
      expect.objectContaining({ message: expect.stringContaining("503") }),
    );
    warn.mockRestore();
    vi.unstubAllEnvs();
  });

  it("rejects with the abort and logs nothing when the client has gone", async () => {
    const controller = new AbortController();
    controller.abort();
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");

    await expect(
      renderPage(
        new Request("http://localhost/catalog", { signal: controller.signal }),
        htmlShell,
      ),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    vi.restoreAllMocks();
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
