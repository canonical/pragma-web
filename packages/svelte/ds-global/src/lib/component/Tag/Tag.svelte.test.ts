import type { ComponentProps } from "svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it, vi } from "vitest";
import type { Locator } from "vitest/browser";
import type { RenderResult } from "vitest-browser-svelte";
import { render } from "vitest-browser-svelte";
import Component from "./Tag.svelte";

const badge = createRawSnippet(() => ({
  render: () => `<span data-testid="badge">3</span>`,
}));

describe("Tag component", () => {
  const baseProps = {
    value: "Ubuntu",
    "data-testid": "tag",
  } satisfies ComponentProps<typeof Component>;

  describe("root", () => {
    it("renders as a span with the base classes", async () => {
      const page = await render(Component, { ...baseProps });
      const tag = componentLocator(page);

      expect(tag.element().tagName).toBe("SPAN");
      await expect.element(tag).toHaveClass("ds", "tag");
    });

    it("is read-only: it exposes no control and takes no focus", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Status",
        value: "Active",
        icon: "archive",
      });
      const tag = componentLocator(page);

      expect(page.getByRole("button").query()).toBeNull();
      await expect.element(tag).not.toHaveAttribute("tabindex");
      (tag.element() as HTMLElement).focus();
      expect(document.activeElement).not.toBe(tag.element());
    });

    it("forwards native props to the span root", async () => {
      const onmouseenter = vi.fn();
      const page = await render(Component, {
        ...baseProps,
        id: "distro",
        "aria-describedby": "hint",
        onmouseenter,
      });
      const tag = componentLocator(page);
      await tag.hover();

      await expect.element(tag).toHaveAttribute("id", "distro");
      await expect.element(tag).toHaveAttribute("aria-describedby", "hint");
      expect(onmouseenter).toHaveBeenCalledOnce();
    });
  });

  describe("content", () => {
    it("renders the lead with its colon before the value", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Status",
        value: "Active",
      });

      await expect.element(page.getByText("Status:")).toHaveClass("lead");
      await expect.element(page.getByText("Active")).toHaveClass("value");
    });

    it("reads as 'lead: value', with a space after the colon", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Status",
        value: "Active",
      });

      expect(componentLocator(page).element().textContent).toBe(
        "Status: Active",
      );
    });

    it("renders no lead without one", async () => {
      const page = await render(Component, { ...baseProps });

      expect(
        componentLocator(page).element().querySelector(".lead"),
      ).toBeNull();
    });

    it("renders a decorative design-system icon", async () => {
      const page = await render(Component, {
        ...baseProps,
        value: "Archived",
        icon: "archive",
      });
      const icon = componentLocator(page)
        .element()
        .querySelector(".icon > svg");

      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(icon?.querySelector("use")?.getAttribute("href")).toBe(
        "/icons/archive.svg#archive",
      );
    });

    it("orders the icon, lead, value and badge", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Projects",
        value: "Active",
        icon: "archive",
        badge,
      });
      const slots = Array.from(
        componentLocator(page).element().children,
        (child) => child.className,
      );

      expect(slots).toEqual(["icon", "lead", "value", "badge"]);
    });

    it("wraps the badge in its slot", async () => {
      const page = await render(Component, { ...baseProps, badge });

      expect(page.getByTestId("badge").element().parentElement).toHaveClass(
        "badge",
      );
    });
  });

  describe("title", () => {
    it("exposes the lead and value as a native tooltip", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Status",
        value: "Active",
      });

      await expect
        .element(componentLocator(page))
        .toHaveAttribute("title", "Status: Active");
    });

    it("uses the value alone without a lead", async () => {
      const page = await render(Component, { ...baseProps });

      await expect
        .element(componentLocator(page))
        .toHaveAttribute("title", "Ubuntu");
    });

    it("accepts a native title override", async () => {
      const page = await render(Component, {
        ...baseProps,
        title: "Distribution",
      });

      await expect
        .element(componentLocator(page))
        .toHaveAttribute("title", "Distribution");
    });
  });

  describe("classes", () => {
    it("orders the base, severity, release and consumer classes", async () => {
      const page = await render(Component, {
        ...baseProps,
        value: "Running",
        severity: "information",
        release: "beta",
        class: "custom",
      });

      expect(componentLocator(page).element().className).toBe(
        "ds tag information beta custom",
      );
    });
  });

  describe("props", () => {
    it("requires a value and takes no children", () => {
      // @ts-expect-error - a tag needs a value
      const withoutValue: ComponentProps<typeof Component> = {
        lead: "Status",
      };
      const withChildren: ComponentProps<typeof Component> = {
        value: "Active",
        // @ts-expect-error - a tag's text comes from value and lead
        children: badge,
      };

      expect([withoutValue, withChildren]).toHaveLength(2);
    });

    it("do not leak design-system props to the DOM", async () => {
      const page = await render(Component, {
        ...baseProps,
        lead: "Status",
        value: "Active",
        icon: "archive",
        badge,
        severity: "information",
        release: "beta",
      });
      const tag = componentLocator(page);

      for (const leaked of [
        "lead",
        "value",
        "icon",
        "badge",
        "severity",
        "release",
      ]) {
        await expect.element(tag).not.toHaveAttribute(leaked);
      }
    });
  });
});

function componentLocator(page: RenderResult<typeof Component>): Locator {
  return page.getByTestId("tag");
}
