import { createRawSnippet } from "svelte";
import { describe, expect, it, vi } from "vitest";
import type { Locator } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Component from "./Chip.svelte";
import type { ChipProps } from "./types.js";

const badge = createRawSnippet(() => ({
  render: () => `<span data-testid="badge">3</span>`,
}));

/** Clicks through the DOM, which a disabled button ignores, as a user's click would. */
const domClick = (locator: Locator) =>
  (locator.element() as HTMLElement).click();

describe("Chip component", () => {
  describe("action chip", () => {
    it("renders as a non-submitting button named by its text", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        onclick: vi.fn(),
      });
      const chip = page.getByRole("button", { name: "Owner: Bob" });

      await expect.element(chip).toHaveAttribute("type", "button");
      await expect.element(chip).toHaveClass("ds", "chip");
      expect(page.getByRole("button").elements()).toHaveLength(1);
    });

    it("accepts a native type override", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        onclick: vi.fn(),
        type: "submit",
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("type", "submit");
    });

    it("calls onclick when activated", async () => {
      const onclick = vi.fn();
      const page = await render(Component, { value: "Ubuntu", onclick });
      await page.getByRole("button").click();

      expect(onclick).toHaveBeenCalledOnce();
    });

    it("does not call onclick when disabled", async () => {
      const onclick = vi.fn();
      const page = await render(Component, {
        value: "Ubuntu",
        onclick,
        disabled: true,
      });
      domClick(page.getByRole("button"));

      await expect.element(page.getByRole("button")).toBeDisabled();
      expect(onclick).not.toHaveBeenCalled();
    });

    it("forwards native props to the button root", async () => {
      const onmouseenter = vi.fn();
      const page = await render(Component, {
        value: "Ubuntu",
        onclick: vi.fn(),
        onmouseenter,
        "aria-describedby": "hint",
      });
      const chip = page.getByRole("button");
      await chip.hover();

      await expect.element(chip).toHaveAttribute("aria-describedby", "hint");
      expect(onmouseenter).toHaveBeenCalledOnce();
    });
  });

  describe("dismissible chip", () => {
    it("renders as a span whose only action is the dismiss control", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        ondismiss: vi.fn(),
        "data-testid": "chip",
      });
      const chip = page.getByTestId("chip");

      expect(chip.element().tagName).toBe("SPAN");
      await expect.element(chip).toHaveClass("ds", "chip");
      expect(page.getByRole("button").elements()).toHaveLength(1);
      expect(chip.element()).toContainElement(
        page.getByRole("button").element() as HTMLElement,
      );
    });

    it("forwards native props to the span root", async () => {
      const page = await render(Component, {
        value: "Bob",
        ondismiss: vi.fn(),
        "data-testid": "chip",
        "aria-describedby": "hint",
      });

      await expect
        .element(page.getByTestId("chip"))
        .toHaveAttribute("aria-describedby", "hint");
    });

    it("does not leak ondismiss or dismissProps to the DOM", async () => {
      const page = await render(Component, {
        value: "Bob",
        ondismiss: vi.fn(),
        dismissProps: { disabled: true },
        "data-testid": "chip",
      });
      const chip = page.getByTestId("chip");

      await expect.element(chip).not.toHaveAttribute("ondismiss");
      await expect.element(chip).not.toHaveAttribute("dismissprops");
    });
  });

  describe("dismiss control", () => {
    it("names it after the lead and value", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        ondismiss: vi.fn(),
      });

      await expect
        .element(page.getByRole("button", { name: "Dismiss Owner: Bob" }))
        .toBeInTheDocument();
    });

    it("names it after the value alone without a lead", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
      });

      await expect
        .element(page.getByRole("button", { name: "Dismiss Ubuntu" }))
        .toBeInTheDocument();
    });

    it("renames it when the chip's text changes", async () => {
      const page = await render(Component, {
        value: "Bob",
        ondismiss: vi.fn(),
      });
      await page.rerender({ value: "Alice" });

      await expect
        .element(page.getByRole("button", { name: "Dismiss Alice" }))
        .toBeInTheDocument();
    });

    it("accepts an aria-label override through dismissProps", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        ondismiss: vi.fn(),
        dismissProps: { "aria-label": "Remove Bob" },
      });

      await expect
        .element(page.getByRole("button", { name: "Remove Bob" }))
        .toBeInTheDocument();
    });

    it("calls ondismiss when activated", async () => {
      const ondismiss = vi.fn();
      const page = await render(Component, { value: "Ubuntu", ondismiss });
      await page.getByRole("button").click();

      expect(ondismiss).toHaveBeenCalledOnce();
    });

    it("does not call ondismiss when disabled", async () => {
      const ondismiss = vi.fn();
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss,
        dismissProps: { disabled: true },
      });
      domClick(page.getByRole("button"));

      await expect.element(page.getByRole("button")).toBeDisabled();
      expect(ondismiss).not.toHaveBeenCalled();
    });

    it("defaults to a non-submitting button", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("type", "button");
    });

    it("accepts a native type override through dismissProps", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
        dismissProps: { type: "submit" },
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("type", "submit");
    });

    it("orders the base and consumer classes", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
        dismissProps: { class: "custom" },
      });

      expect(page.getByRole("button").element().className).toBe(
        "ds chip-dismiss custom",
      );
    });

    it("forwards native props through dismissProps", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
        dismissProps: { title: "Remove" },
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("title", "Remove");
    });

    it("renders the close icon", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        ondismiss: vi.fn(),
      });

      expect(
        page
          .getByRole("button")
          .element()
          .querySelector("use")
          ?.getAttribute("href"),
      ).toBe("/icons/close.svg#close");
    });
  });

  describe("content", () => {
    it("renders the lead with its colon before the value", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        onclick: vi.fn(),
      });

      await expect.element(page.getByText("Owner:")).toHaveClass("lead");
      await expect.element(page.getByText("Bob")).toHaveClass("value");
    });

    it("renders a design-system icon before the text", async () => {
      const page = await render(Component, {
        value: "Archive",
        icon: "archive",
        onclick: vi.fn(),
      });
      const icon = page
        .getByRole("button")
        .element()
        .querySelector(".icon > svg");

      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(icon?.querySelector("use")?.getAttribute("href")).toBe(
        "/icons/archive.svg#archive",
      );
    });

    it("renders the badge after the value", async () => {
      const page = await render(Component, {
        value: "Projects",
        badge,
        onclick: vi.fn(),
      });
      const slot = page.getByTestId("badge").element().parentElement;

      expect(slot).toHaveClass("badge");
      expect(page.getByText("Projects").element().nextElementSibling).toBe(
        slot,
      );
    });
  });

  describe("title", () => {
    it("exposes the lead and value as a native tooltip", async () => {
      const page = await render(Component, {
        lead: "Owner",
        value: "Bob",
        onclick: vi.fn(),
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("title", "Owner: Bob");
    });

    it("uses the value alone without a lead", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        onclick: vi.fn(),
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("title", "Ubuntu");
    });

    it("accepts a native title override", async () => {
      const page = await render(Component, {
        value: "Ubuntu",
        title: "Distribution",
        onclick: vi.fn(),
      });

      await expect
        .element(page.getByRole("button"))
        .toHaveAttribute("title", "Distribution");
    });
  });

  describe("classes", () => {
    it("orders the base, severity, release and consumer classes", async () => {
      const page = await render(Component, {
        value: "Running",
        severity: "information",
        release: "beta",
        class: "custom",
        onclick: vi.fn(),
      });

      expect(page.getByRole("button").element().className).toBe(
        "ds chip information beta custom",
      );
    });
  });

  describe("action union", () => {
    it("rejects a chip with both actions, with neither, or with stray dismissProps", () => {
      // @ts-expect-error - a chip cannot have both onclick and ondismiss
      const both: ChipProps = {
        value: "Bob",
        onclick: vi.fn(),
        ondismiss: vi.fn(),
      };
      // @ts-expect-error - a chip needs onclick or ondismiss; use a Tag for read-only metadata
      const neither: ChipProps = { value: "Bob" };
      // @ts-expect-error - dismissProps only exists on a dismissible chip
      const strayDismissProps: ChipProps = {
        value: "Bob",
        onclick: vi.fn(),
        dismissProps: {},
      };

      expect([both, neither, strayDismissProps]).toHaveLength(3);
    });
  });

  describe("design-system props", () => {
    it.each([
      ["button", { onclick: vi.fn() }],
      ["span", { ondismiss: vi.fn() }],
    ] as const)(
      "do not leak to the DOM from the %s root",
      async (_, action) => {
        const props = {
          lead: "Owner",
          value: "Bob",
          icon: "user",
          badge,
          severity: "information",
          release: "beta",
          ...action,
        } as ChipProps;
        const page = await render(Component, {
          ...props,
          "data-testid": "chip",
        });
        const chip = page.getByTestId("chip");

        for (const leaked of [
          "lead",
          "value",
          "icon",
          "badge",
          "severity",
          "release",
        ]) {
          await expect.element(chip).not.toHaveAttribute(leaked);
        }
      },
    );
  });
});
