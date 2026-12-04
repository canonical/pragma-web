// Ported from @canonical/react-ds-app SideNavigation ItemSecondary

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import ItemSecondary from "./ItemSecondary.svelte";

describe("ItemSecondary SSR", () => {
  it("renders without throwing", () => {
    const page = render(ItemSecondary, { props: { children: "Settings" } });
    expect(page.container.innerHTML).toContain(
      "ds side-navigation-item-secondary",
    );
    expect(page.container.innerHTML).toContain('aria-expanded="false"');
  });
});
