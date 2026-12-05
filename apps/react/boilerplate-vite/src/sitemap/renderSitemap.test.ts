import { describe, expect, it } from "vitest";
import renderSitemap from "./renderSitemap.js";

describe("renderSitemap", () => {
  it("renders /sitemap.xml as XML", async () => {
    const response = await renderSitemap(
      new Request("http://localhost/sitemap.xml"),
      "https://example.com",
    );

    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toMatch(/xml/);
    expect(await response?.text()).toContain("<loc>https://example.com/</loc>");
  });

  it("passes on any other path", async () => {
    await expect(
      renderSitemap(
        new Request("http://localhost/catalog"),
        "https://example.com",
      ),
    ).resolves.toBeNull();
  });
});
