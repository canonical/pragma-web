import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Component from "./Tag.js";

describe("Tag SSR", () => {
  it("renders a span with its lead and value", () => {
    const html = renderToString(
      <Component lead="Status" value="Active" severity="warning" />,
    );

    expect(html).toBe(
      '<span title="Status: Active" class="ds tag warning">' +
        '<span class="lead">Status:</span> <span class="value">Active</span>' +
        "</span>",
    );
  });

  it("renders the icon and badge slots around the value", () => {
    const html = renderToString(
      <Component
        value="Stable"
        icon="archive"
        release="stable"
        badge={<span>3</span>}
      />,
    );

    expect(html).toBe(
      '<span title="Stable" class="ds tag stable">' +
        '<span class="icon">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true">' +
        '<use href="/icons/archive.svg#archive"></use></svg>' +
        "</span>" +
        '<span class="value">Stable</span>' +
        '<span class="badge"><span>3</span></span>' +
        "</span>",
    );
  });
});
