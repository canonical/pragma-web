// Ported from @canonical/react-ds-app SideNavigation SecondaryNavigation

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import SecondaryNavigation from "./SecondaryNavigation.svelte";

describe("SecondaryNavigation SSR", () => {
  it("renders without throwing", () => {
    const page = render(SecondaryNavigation, {
      props: { title: "Settings", root: { key: "settings" } },
    });
    expect(page.container.innerHTML).toContain("ds side-navigation-secondary");
    expect(page.container.innerHTML).toContain('<nav aria-label="Settings">');
  });
});
