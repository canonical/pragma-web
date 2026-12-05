// Ported from @canonical/react-ds-app SideNavigation CollapseToggle

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import CollapseToggle from "./CollapseToggle.svelte";

describe("CollapseToggle SSR", () => {
  it("renders without throwing", () => {
    const page = render(CollapseToggle, { props: { expanded: true } });
    expect(page.container.innerHTML).toContain("ds collapse-toggle");
    expect(page.container.innerHTML).toContain('aria-expanded="true"');
  });

  it("renders the tooltip's target, its message left to the client", () => {
    const page = render(CollapseToggle, { props: { expanded: false } });
    const target = page.container.querySelector(
      ".tooltip-area > .target",
    ) as HTMLElement;
    expect(target.getAttribute("aria-describedby")).toBeTruthy();
    expect(target.querySelector("button.ds.collapse-toggle")).not.toBeNull();
    expect(page.container.querySelector("[role='tooltip']")).toBeNull();
  });
});
