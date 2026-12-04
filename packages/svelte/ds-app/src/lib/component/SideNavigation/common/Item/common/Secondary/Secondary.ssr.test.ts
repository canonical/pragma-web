// Ported from @canonical/react-ds-app SideNavigation Secondary

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Secondary from "./Secondary.svelte";

describe("Secondary SSR", () => {
  it("renders without throwing", () => {
    const page = render(Secondary, { props: { children: "Settings" } });
    expect(page.container.innerHTML).toContain(
      'class="ds side-navigation-item" data-variant="secondary"',
    );
    expect(page.container.innerHTML).toContain('aria-expanded="false"');
  });
});
