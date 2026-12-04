// Ported from @canonical/react-ds-app SideNavigation SecondaryNavigation

import { describe, expect, it } from "vitest";
import { page as browser } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { NavRoot } from "../../types.js";
import SecondaryNavigation from "./SecondaryNavigation.svelte";

const root: NavRoot = {
  key: "settings",
  items: [
    {
      key: "general",
      label: "General",
      items: [{ url: "/settings/security", label: "Security" }],
    },
  ],
};

describe("SecondaryNavigation", () => {
  it("renders the title as the header's heading on desktop", async () => {
    await browser.viewport(900, 800);
    const page = await render(SecondaryNavigation, { title: "Settings", root });
    const heading = page
      .getByRole("heading", { level: 2, name: "Settings" })
      .element();
    expect(
      heading.closest("header")?.classList.contains("side-navigation-header"),
    ).toBe(true);
  });

  it("names its navigation landmark after the title", async () => {
    const page = await render(SecondaryNavigation, { title: "Settings", root });
    await expect
      .element(
        page
          .getByRole("navigation", { name: "Settings" })
          .getByRole("link", { name: "Security" }),
      )
      .toHaveAttribute("href", "/settings/security");
  });

  it("has no footer", async () => {
    const page = await render(SecondaryNavigation, { title: "Settings", root });
    expect(page.container.querySelector("footer")).toBeNull();
  });
});
