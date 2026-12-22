// Ported from @canonical/react-ds-app SideNavigation Secondary

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Secondary from "./Secondary.svelte";

describe("Secondary", () => {
  it("renders a disclosure button with a right chevron", async () => {
    const page = await render(Secondary, { children: "Settings" });
    const button = page.getByRole("button", { name: "Settings" });
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
    expect(button.element().hasAttribute("aria-controls")).toBe(false);
    expect(
      page.container.querySelector(".end.caret use[href$='chevron-right']"),
    ).not.toBeNull();
  });

  it("references its pane while open", async () => {
    const page = await render(Secondary, {
      open: true,
      controls: "pane",
      children: "Settings",
    });
    const button = page.getByRole("button", { name: "Settings" });
    await expect.element(button).toHaveAttribute("aria-expanded", "true");
    await expect.element(button).toHaveAttribute("aria-controls", "pane");
  });

  it("calls ontoggle when activated", async () => {
    const ontoggle = vi.fn();
    const page = await render(Secondary, {
      ontoggle,
      children: "Settings",
    });
    await page.getByRole("button", { name: "Settings" }).click();
    expect(ontoggle).toHaveBeenCalledOnce();
  });

  it("marks the row holding the current page", async () => {
    const page = await render(Secondary, {
      active: true,
      children: "Settings",
    });
    expect(
      page.container
        .querySelector('.ds.side-navigation-item[data-variant="secondary"]')
        ?.getAttribute("data-active"),
    ).toBe("true");
  });
});
