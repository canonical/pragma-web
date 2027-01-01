import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Component from "./Chip.js";

describe("Chip SSR", () => {
  it("renders an action chip as a non-submitting button", () => {
    const html = renderToString(
      <Component lead="Owner" value="Bob" onClick={() => {}} />,
    );

    expect(html).toBe(
      '<button type="button" title="Owner: Bob" class="ds chip">' +
        '<span class="lead">Owner:</span> <span class="value">Bob</span>' +
        "</button>",
    );
  });

  it("renders a dismissible chip as a span holding its dismiss control", () => {
    const html = renderToString(
      <Component value="Bob" severity="warning" onDismiss={() => {}} />,
    );

    expect(html).toBe(
      '<span title="Bob" class="ds chip warning">' +
        '<span class="value">Bob</span>' +
        '<button type="button" aria-label="Dismiss Bob" class="ds chip-dismiss">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true">' +
        '<use href="/icons/close.svg#close"></use></svg>' +
        "</button></span>",
    );
  });

  it("renders the icon and badge slots in order", () => {
    const html = renderToString(
      <Component
        value="Projects"
        icon="archive"
        badge={<span>3</span>}
        onClick={() => {}}
      />,
    );

    expect(html.indexOf('class="icon"')).toBeLessThan(
      html.indexOf('class="value"'),
    );
    expect(html.indexOf('class="value"')).toBeLessThan(
      html.indexOf('class="badge"'),
    );
  });
});
