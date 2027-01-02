import type { RenderResult } from "@canonical/svelte-ssr-test";
import { render } from "@canonical/svelte-ssr-test";
import type { ComponentProps } from "svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import Component from "./Tag.svelte";

const badge = createRawSnippet(() => ({ render: () => "<span>3</span>" }));

describe("Tag SSR", () => {
  const baseProps = {
    value: "Active",
    "data-testid": "tag",
  } satisfies ComponentProps<typeof Component>;

  it("doesn't throw", () => {
    expect(() => {
      render(Component, { props: { ...baseProps } });
    }).not.toThrow();
  });

  it("renders a span with its lead and value", () => {
    const page = render(Component, {
      props: { value: "Active", lead: "Status", severity: "warning" },
    });

    expect(markup(page)).toBe(
      '<span title="Status: Active" class="ds tag warning">' +
        '<span class="lead">Status:</span> <span class="value">Active</span>' +
        "</span>",
    );
  });

  it("renders the icon and badge slots around the value", () => {
    const page = render(Component, {
      props: { value: "Stable", icon: "archive", release: "stable", badge },
    });

    expect(markup(page)).toBe(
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

  it("reads as 'lead: value', with a space after the colon", () => {
    const page = render(Component, {
      props: { ...baseProps, lead: "Status" },
    });

    expect(page.getByTestId("tag").textContent).toBe("Status: Active");
  });
});

/** The rendered markup, without the comments Svelte adds for hydration. */
function markup(page: RenderResult): string {
  return page.container.innerHTML.replaceAll(/<!--.*?-->/g, "");
}
