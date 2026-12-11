// Ported from @canonical/react-ds-app SideNavigation PrimaryNavigation

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import PrimaryNavigation from "./PrimaryNavigation.svelte";

describe("PrimaryNavigation SSR", () => {
  it("renders without throwing", () => {
    const page = render(PrimaryNavigation, { props: {} });
    expect(page.container.innerHTML).toContain("ds side-navigation-primary");
    expect(page.container.innerHTML).toContain('data-expanded="true"');
  });
});
