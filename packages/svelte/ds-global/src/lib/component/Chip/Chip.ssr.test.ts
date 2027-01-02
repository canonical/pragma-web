import type { RenderResult } from "@canonical/svelte-ssr-test";
import { render } from "@canonical/svelte-ssr-test";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import Component from "./Chip.svelte";

describe("Chip SSR", () => {
  it("renders an action chip as a non-submitting button", () => {
    const page = render(Component, {
      props: { lead: "Owner", value: "Bob", onclick: () => {} },
    });

    expect(markup(page)).toBe(
      '<button type="button" title="Owner: Bob" class="ds chip">' +
        '<span class="lead">Owner:</span> <span class="value">Bob</span>' +
        "</button>",
    );
  });

  it("renders a dismissible chip as a span holding its dismiss control", () => {
    const page = render(Component, {
      props: { value: "Bob", severity: "warning", ondismiss: () => {} },
    });

    expect(markup(page)).toBe(
      '<span title="Bob" class="ds chip warning">' +
        '<span class="value">Bob</span>' +
        '<button type="button" aria-label="Dismiss Bob" class="ds chip-dismiss">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true">' +
        '<use href="/icons/close.svg#close"></use></svg>' +
        "</button></span>",
    );
  });

  it("renders the icon and badge slots in order", () => {
    const html = markup(
      render(Component, {
        props: {
          value: "Projects",
          icon: "archive",
          badge: createRawSnippet(() => ({ render: () => "<span>3</span>" })),
          onclick: () => {},
        },
      }),
    );

    expect(html.indexOf('class="icon"')).toBeLessThan(
      html.indexOf('class="value"'),
    );
    expect(html.indexOf('class="value"')).toBeLessThan(
      html.indexOf('class="badge"'),
    );
  });
});

/** The rendered markup, without the comments Svelte adds for hydration. */
function markup(page: RenderResult): string {
  return page.container.innerHTML.replaceAll(/<!--.*?-->/g, "");
}
