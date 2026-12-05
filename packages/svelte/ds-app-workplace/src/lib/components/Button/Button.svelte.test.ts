import type { Locator } from "@vitest/browser/context";
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import type { RenderResult } from "vitest-browser-svelte";
import { render } from "vitest-browser-svelte";
import Component from "./Button.svelte";
import {
  buttonChildren,
  buttonChildrenText,
  buttonIcon,
  complexChildren,
  complexChildrenText,
  iconTestId,
  submitChildren,
  submitChildrenText,
} from "./test.fixtures.svelte";

describe("Button component", () => {
  const baseProps = {
    "data-testid": "button",
    children: buttonChildren,
  } satisfies ComponentProps<typeof Component>;

  describe("rendering", () => {
    it("renders children", async () => {
      const page = await render(Component, { ...baseProps });
      await expect
        .element(page.getByText(buttonChildrenText))
        .toBeInTheDocument();
    });

    it("renders as a button element", async () => {
      const page = await render(Component, { ...baseProps });
      const root = componentLocator(page).element();
      expect(root.tagName).toBe("BUTTON");
    });

    it("applies base classes", async () => {
      const page = await render(Component, { ...baseProps });
      await expect.element(componentLocator(page)).toHaveClass("ds", "button");
    });

    it("renders without children", async () => {
      const page = await render(Component, { "aria-label": "Empty button" });
      await expect.element(page.getByRole("button")).toBeInTheDocument();
    });
  });

  describe("class prop", () => {
    it("applies custom class", async () => {
      const page = await render(Component, {
        ...baseProps,
        class: "test-class",
      });
      await expect.element(componentLocator(page)).toHaveClass("test-class");
    });

    it("preserves base classes with custom class", async () => {
      const page = await render(Component, { ...baseProps, class: "custom" });
      await expect
        .element(componentLocator(page))
        .toHaveClass("ds", "button", "custom");
    });
  });

  describe("importance modifier", () => {
    it("applies primary importance class by default", async () => {
      const page = await render(Component, { ...baseProps });
      await expect.element(componentLocator(page)).toHaveClass("primary");
    });

    it("applies secondary importance class", async () => {
      const page = await render(Component, {
        ...baseProps,
        importance: "secondary",
      });
      await expect.element(componentLocator(page)).toHaveClass("secondary");
    });

    it("applies tertiary importance class", async () => {
      const page = await render(Component, {
        ...baseProps,
        importance: "tertiary",
      });
      await expect.element(componentLocator(page)).toHaveClass("tertiary");
    });
  });

  describe("anticipation modifier", () => {
    it("applies constructive anticipation class", async () => {
      const page = await render(Component, {
        ...baseProps,
        anticipation: "constructive",
      });
      await expect.element(componentLocator(page)).toHaveClass("constructive");
    });

    it("applies caution anticipation class", async () => {
      const page = await render(Component, {
        ...baseProps,
        anticipation: "caution",
      });
      await expect.element(componentLocator(page)).toHaveClass("caution");
    });

    it("applies destructive anticipation class", async () => {
      const page = await render(Component, {
        ...baseProps,
        anticipation: "destructive",
      });
      await expect.element(componentLocator(page)).toHaveClass("destructive");
    });
  });

  describe("orthogonal modifiers", () => {
    it("applies both importance and anticipation classes", async () => {
      const page = await render(Component, {
        ...baseProps,
        importance: "primary",
        anticipation: "destructive",
      });
      await expect
        .element(componentLocator(page))
        .toHaveClass("primary", "destructive");
    });
  });

  describe("variant prop", () => {
    it("applies link variant class", async () => {
      const page = await render(Component, { ...baseProps, variant: "link" });
      await expect.element(componentLocator(page)).toHaveClass("link");
    });
  });

  describe("icon prop", () => {
    it("renders the icon slot when provided", async () => {
      const page = await render(Component, { ...baseProps, icon: buttonIcon });
      const iconSlot = page.container.querySelector(".icon");
      expect(iconSlot).not.toBeNull();
    });

    it("renders the icon before the label in DOM order", async () => {
      const page = await render(Component, { ...baseProps, icon: buttonIcon });
      const button = componentLocator(page).element();
      const children = Array.from(button.children);
      const iconSlotIndex = children.findIndex((el) =>
        el.classList.contains("icon"),
      );
      const labelIndex = children.findIndex((el) =>
        el.classList.contains("label"),
      );
      expect(iconSlotIndex).toBeLessThan(labelIndex);
    });

    it("wraps the icon in the icon slot class", async () => {
      const page = await render(Component, { ...baseProps, icon: buttonIcon });
      const iconWrapper = page.container.querySelector(
        `[data-testid='${iconTestId}']`,
      )?.parentElement;
      expect(iconWrapper).toHaveClass("icon");
    });

    it("renders icon-only button", async () => {
      const page = await render(Component, {
        icon: buttonIcon,
        "aria-label": "Close",
      });
      expect(
        page.container.querySelector(`[data-testid='${iconTestId}']`),
      ).not.toBeNull();
      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("aria-label", "Close");
    });
  });

  describe("accessibility", () => {
    it("derives its accessible name from children without aria-label", async () => {
      const page = await render(Component, { children: submitChildren });
      const button = page.getByRole("button", { name: submitChildrenText });
      await expect.element(button).not.toHaveAttribute("aria-label");
    });

    it("derives its accessible name from snippet children content", async () => {
      const page = await render(Component, { children: complexChildren });
      const button = page.getByRole("button", { name: complexChildrenText });
      await expect.element(button).not.toHaveAttribute("aria-label");
    });

    it("applies an explicit aria-label", async () => {
      const page = await render(Component, {
        ...baseProps,
        "aria-label": "Submit form",
      });
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("aria-label", "Submit form");
    });
  });

  describe("disabled state", () => {
    it("is not disabled by default", async () => {
      const page = await render(Component, { ...baseProps });
      const root = componentLocator(page).element() as HTMLButtonElement;
      expect(root.disabled).toBe(false);
    });

    it("can be disabled", async () => {
      const page = await render(Component, { ...baseProps, disabled: true });
      const root = componentLocator(page).element() as HTMLButtonElement;
      expect(root.disabled).toBe(true);
    });
  });

  describe("loading state", () => {
    it("overlays a Spinner while loading", async () => {
      const page = await render(Component, { ...baseProps, loading: true });
      const spinner = page.container.querySelector(
        ".loading-spinner .ds.icon.spinner",
      );
      expect(spinner).not.toBeNull();
    });

    it("marks the button aria-disabled and keeps it focusable", async () => {
      const page = await render(Component, { ...baseProps, loading: true });
      const root = componentLocator(page).element() as HTMLButtonElement;
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("aria-disabled", "true");
      expect(root.disabled).toBe(false);
      root.focus();
      await expect.element(componentLocator(page)).toHaveFocus();
    });

    it("keeps its accessible name while loading", async () => {
      const page = await render(Component, {
        children: submitChildren,
        loading: true,
      });
      await expect
        .element(page.getByRole("button", { name: submitChildrenText }))
        .toBeInTheDocument();
    });

    it("blocks activation while loading", async () => {
      const onclick = vi.fn();
      const page = await render(Component, {
        ...baseProps,
        loading: true,
        onclick,
      });
      (componentLocator(page).element() as HTMLButtonElement).click();
      expect(onclick).not.toHaveBeenCalled();
    });

    it("announces the loading label from a status region outside the button", async () => {
      const page = await render(Component, {
        ...baseProps,
        loading: true,
        loadingLabel: "Saving changes",
      });
      const status = page.getByRole("status");
      await expect.element(status).toHaveTextContent("Saving changes");
      expect(componentLocator(page).element().contains(status.element())).toBe(
        false,
      );
    });

    it("announces a default loading label", async () => {
      const page = await render(Component, { ...baseProps, loading: true });
      await expect
        .element(page.getByRole("status"))
        .toHaveTextContent("Loading");
    });

    it("keeps an empty status region when loading is false", async () => {
      const page = await render(Component, { ...baseProps, loading: false });
      expect(page.getByRole("status").element().textContent?.trim()).toBe("");
    });

    it("renders no status region when loading is not set", async () => {
      const page = await render(Component, { ...baseProps });
      expect(page.container.querySelector('[role="status"]')).toBeNull();
    });

    it("stays natively disabled when also disabled", async () => {
      const page = await render(Component, {
        ...baseProps,
        loading: true,
        disabled: true,
      });
      const root = componentLocator(page).element() as HTMLButtonElement;
      expect(root.disabled).toBe(true);
      expect(root.hasAttribute("aria-disabled")).toBe(false);
    });

    it("applies the loading class", async () => {
      const page = await render(Component, { ...baseProps, loading: true });
      await expect.element(componentLocator(page)).toHaveClass("loading");
    });

    it("keeps the label in the DOM while loading (preserves width, no collapse)", async () => {
      const page = await render(Component, { ...baseProps, loading: true });
      const label = page.container.querySelector(".label");
      expect(label).not.toBeNull();
      expect(label?.textContent).toContain(buttonChildrenText);
    });

    it("keeps the consumer icon in the DOM but adds the Spinner overlay", async () => {
      const page = await render(Component, {
        ...baseProps,
        loading: true,
        icon: buttonIcon,
      });
      expect(page.container.querySelector(".icon")).not.toBeNull();
      expect(page.container.querySelector(".loading-spinner")).not.toBeNull();
    });

    it("is neither blocked nor disabled when not loading", async () => {
      const page = await render(Component, { ...baseProps });
      const root = componentLocator(page).element() as HTMLButtonElement;
      expect(root.hasAttribute("aria-disabled")).toBe(false);
      expect(root.disabled).toBe(false);
    });
  });

  describe("HTML attributes", () => {
    it("passes through HTML button attributes", async () => {
      const page = await render(Component, {
        ...baseProps,
        type: "submit",
        name: "submitBtn",
        value: "submit",
      });
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("type", "submit");
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("name", "submitBtn");
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("value", "submit");
    });

    it("applies id prop", async () => {
      const page = await render(Component, { ...baseProps, id: "my-button" });
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("id", "my-button");
    });

    it("applies style prop", async () => {
      const page = await render(Component, {
        ...baseProps,
        style: "color: red;",
      });
      await expect
        .element(componentLocator(page))
        .toHaveStyle({ color: "rgb(255, 0, 0)" });
    });
  });
});

// Selects the component root by the testid set in baseProps.
function componentLocator(page: RenderResult<typeof Component>): Locator {
  return page.getByTestId("button");
}
