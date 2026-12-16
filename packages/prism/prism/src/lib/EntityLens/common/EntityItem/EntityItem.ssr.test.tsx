import { describe, expect, it } from "vitest";
import { serveLens } from "../../../../testing/lensSite.js";

describe("the page of a thing, as the server sends it", () => {
  it("answers 200 with the thing's header for a thing the graph has", async () => {
    const { html, status } = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/a")}`,
    );

    expect(status).toBe(200);
    expect(html).toContain("Note A");
  });

  it("answers 404, saying so, for an address the graph does not have", async () => {
    const { html, status } = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/none")}`,
    );

    expect(status).toBe(404);
    expect(html).toContain("Nothing in the graph has the address");
  });
});
