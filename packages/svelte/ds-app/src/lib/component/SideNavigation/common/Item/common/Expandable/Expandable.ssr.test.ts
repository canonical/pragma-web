// Ported from @canonical/react-ds-app SideNavigation Expandable

import { render } from "@canonical/svelte-ssr-test";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import Expandable from "./Expandable.svelte";

describe("Expandable SSR", () => {
  it("renders without throwing", () => {
    const page = render(Expandable, {
      props: {
        heading: "Hardware",
        defaultExpanded: true,
        children: createRawSnippet(() => ({
          render: () => "<li>Machines</li>",
        })),
      },
    });
    expect(page.container.innerHTML).toContain(
      'class="ds side-navigation-item" data-variant="expandable"',
    );
    expect(page.container.innerHTML).toContain("Hardware");
    expect(page.container.innerHTML).toContain("Machines");
    expect(page.container.querySelector("details")?.hasAttribute("open")).toBe(
      true,
    );
  });
});
