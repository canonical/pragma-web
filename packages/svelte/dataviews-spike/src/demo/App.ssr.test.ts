import { describe, expect, it } from "vitest";
import { readPage, renderPage } from "./entry-server.js";

describe("renderPage", () => {
  it("draws the page the address asks for, with links that carry it", () => {
    const { body } = renderPage(
      "/?kind=pattern&sort=name__desc&page=2&size=10&theme=dark",
    );
    expect(body.match(/data-table-row"/g)).toHaveLength(10);
    expect(body).toContain(
      'href="/?theme=dark&amp;kind=pattern&amp;sort=kind__asc&amp;page=1&amp;size=10"',
    );
    expect(body).toContain('aria-sort="descending"');
    expect(body).not.toContain("aria-selected");
  });

  it("withholds a clause it cannot run, and says so", () => {
    const { body } = renderPage("/?kind=nothing");
    expect(body).toContain('data-status="refused"');
    expect(body).not.toContain('data-table-row"');
  });

  it("hands over plain JSON", () => {
    const { handoff } = renderPage("/?kind=group");
    expect(JSON.parse(JSON.stringify(handoff))).toEqual(handoff);
    expect(handoff.loaded).toEqual(readPage(new URLSearchParams("kind=group")));
  });

  it("keeps one request's query out of the next", () => {
    renderPage("/?kind=pattern&size=10");
    const { handoff } = renderPage("/");
    expect(handoff.loaded.query.slice.filter).toEqual([]);
  });
});
