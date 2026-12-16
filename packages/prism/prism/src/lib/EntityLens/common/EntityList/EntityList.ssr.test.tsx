import { describe, expect, it } from "vitest";
import { serveLens } from "../../../../testing/lensSite.js";

describe("the list of an entity lens, as the server sends it", () => {
  it("offers, without scripts, no control that needs them: no form, no button, only links", async () => {
    const { html } = await serveLens("/notes");

    expect(html).not.toContain("<form");
    expect(html).not.toContain('type="button"');
    expect(html).not.toContain("Show as");
    expect(html).toContain('href="/notes?after=100"');
  });

  it("says truthfully how much of the class the page holds", async () => {
    const { html } = await serveLens("/notes");

    expect(html).toContain(
      "This page lists 100 of the 105 things of this class.",
    );
  });

  it("serves the page after a cursor, with a link back", async () => {
    const { html } = await serveLens("/notes?after=100");

    expect(html).toContain("Many 99");
    expect(html).toContain("Many 100");
    expect(html).not.toContain("Note A");
    expect(html).toContain("ex:blank");
    expect(html).toContain("This page lists 5 of the 105 things");
    expect(html).toContain('href="/notes?before=101"');
    expect(html).not.toContain("Next page");
  });

  it("serves the page before a cursor", async () => {
    const { html } = await serveLens("/notes?before=101");

    expect(html).toContain("Note A");
    expect(html).not.toContain("Many 100");
    expect(html).toContain('href="/notes?after=100"');
    expect(html).not.toContain("Previous page");
  });

  it("serves an address with a stale query as the first page, not an error", async () => {
    const { html, status } = await serveLens("/notes?after=&page=9");

    expect(status).toBe(200);
    expect(html).toContain("Note A");
  });

  it("serves a page past the end with its count and a way back", async () => {
    const { html } = await serveLens("/notes?after=105");

    expect(html).toContain("This page lists 0 of the 105 things");
    expect(html).not.toContain("<table");
    expect(html).toContain("Nothing is on this page.");
    expect(html).toContain('href="/notes"');
  });
});
