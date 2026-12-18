// Ported from @canonical/react-ds-app SideNavigation Button

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Button from "./Button.svelte";

describe("Button SSR", () => {
  it("renders without throwing", () => {
    const page = render(Button, { props: { children: "Log out" } });
    expect(page.container.innerHTML).toContain(
      'class="ds side-navigation-item" data-variant="button"',
    );
    expect(page.container.innerHTML).toContain("Log out");
    expect(page.container.innerHTML).toContain('type="button"');
  });
});
