import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Component from "./Chip.js";
import type { ChipProps } from "./types.js";

describe("Chip component", () => {
  describe("action chip", () => {
    it("renders as a non-submitting button named by its text", () => {
      render(<Component lead="Owner" value="Bob" onClick={vi.fn()} />);
      const chip = screen.getByRole("button", { name: "Owner: Bob" });

      expect(chip).toHaveAttribute("type", "button");
      expect(chip).toHaveClass("ds", "chip");
      expect(screen.getAllByRole("button")).toHaveLength(1);
    });

    it("accepts a native type override", () => {
      render(<Component value="Ubuntu" onClick={vi.fn()} type="submit" />);

      expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
    });

    it("calls onClick when activated", () => {
      const onClick = vi.fn();
      render(<Component value="Ubuntu" onClick={onClick} />);
      fireEvent.click(screen.getByRole("button"));

      expect(onClick).toHaveBeenCalledOnce();
    });

    it("does not call onClick when disabled", () => {
      const onClick = vi.fn();
      render(<Component value="Ubuntu" onClick={onClick} disabled />);
      fireEvent.click(screen.getByRole("button"));

      expect(screen.getByRole("button")).toBeDisabled();
      expect(onClick).not.toHaveBeenCalled();
    });

    it("forwards native props to the button root", () => {
      const onMouseEnter = vi.fn();
      render(
        <Component
          value="Ubuntu"
          onClick={vi.fn()}
          onMouseEnter={onMouseEnter}
          aria-describedby="hint"
        />,
      );
      const chip = screen.getByRole("button");
      fireEvent.mouseEnter(chip);

      expect(chip).toHaveAttribute("aria-describedby", "hint");
      expect(onMouseEnter).toHaveBeenCalledOnce();
    });
  });

  describe("dismissible chip", () => {
    it("renders as a span whose only action is the dismiss control", () => {
      render(
        <Component
          lead="Owner"
          value="Bob"
          onDismiss={vi.fn()}
          data-testid="chip"
        />,
      );
      const chip = screen.getByTestId("chip");

      expect(chip.tagName).toBe("SPAN");
      expect(chip).toHaveClass("ds", "chip");
      expect(screen.getAllByRole("button")).toHaveLength(1);
      expect(chip).toContainElement(screen.getByRole("button"));
    });

    it("forwards native props to the span root", () => {
      render(
        <Component
          value="Bob"
          onDismiss={vi.fn()}
          data-testid="chip"
          aria-describedby="hint"
        />,
      );

      expect(screen.getByTestId("chip")).toHaveAttribute(
        "aria-describedby",
        "hint",
      );
    });

    it("does not leak onDismiss or dismissProps to the DOM", () => {
      render(
        <Component
          value="Bob"
          onDismiss={vi.fn()}
          dismissProps={{ disabled: true }}
          data-testid="chip"
        />,
      );
      const chip = screen.getByTestId("chip");

      expect(chip).not.toHaveAttribute("ondismiss");
      expect(chip).not.toHaveAttribute("dismissprops");
    });
  });

  describe("dismiss control", () => {
    it("names it after the lead and value", () => {
      render(<Component lead="Owner" value="Bob" onDismiss={vi.fn()} />);

      expect(
        screen.getByRole("button", { name: "Dismiss Owner: Bob" }),
      ).toBeInTheDocument();
    });

    it("names it after the value alone without a lead", () => {
      render(<Component value="Ubuntu" onDismiss={vi.fn()} />);

      expect(
        screen.getByRole("button", { name: "Dismiss Ubuntu" }),
      ).toBeInTheDocument();
    });

    it("renames it when the chip's text changes", () => {
      const { rerender } = render(
        <Component value="Bob" onDismiss={vi.fn()} />,
      );
      rerender(<Component value="Alice" onDismiss={vi.fn()} />);

      expect(
        screen.getByRole("button", { name: "Dismiss Alice" }),
      ).toBeInTheDocument();
    });

    it("accepts an aria-label override through dismissProps", () => {
      render(
        <Component
          lead="Owner"
          value="Bob"
          onDismiss={vi.fn()}
          dismissProps={{ "aria-label": "Remove Bob" }}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Remove Bob" }),
      ).toBeInTheDocument();
    });

    it("calls onDismiss when activated", () => {
      const onDismiss = vi.fn();
      render(<Component value="Ubuntu" onDismiss={onDismiss} />);
      fireEvent.click(screen.getByRole("button"));

      expect(onDismiss).toHaveBeenCalledOnce();
    });

    it("does not call onDismiss when disabled", () => {
      const onDismiss = vi.fn();
      render(
        <Component
          value="Ubuntu"
          onDismiss={onDismiss}
          dismissProps={{ disabled: true }}
        />,
      );
      fireEvent.click(screen.getByRole("button"));

      expect(screen.getByRole("button")).toBeDisabled();
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it("defaults to a non-submitting button", () => {
      render(<Component value="Ubuntu" onDismiss={vi.fn()} />);

      expect(screen.getByRole("button")).toHaveAttribute("type", "button");
    });

    it("accepts a native type override through dismissProps", () => {
      render(
        <Component
          value="Ubuntu"
          onDismiss={vi.fn()}
          dismissProps={{ type: "submit" }}
        />,
      );

      expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
    });

    it("orders the base and consumer classes", () => {
      render(
        <Component
          value="Ubuntu"
          onDismiss={vi.fn()}
          dismissProps={{ className: "custom" }}
        />,
      );

      expect(screen.getByRole("button").className).toBe(
        "ds chip-dismiss custom",
      );
    });

    it("forwards native props through dismissProps", () => {
      render(
        <Component
          value="Ubuntu"
          onDismiss={vi.fn()}
          dismissProps={{ title: "Remove" }}
        />,
      );

      expect(screen.getByRole("button")).toHaveAttribute("title", "Remove");
    });

    it("renders the close icon", () => {
      render(<Component value="Ubuntu" onDismiss={vi.fn()} />);

      expect(screen.getByRole("button").querySelector("use")).toHaveAttribute(
        "href",
        "/icons/close.svg#close",
      );
    });
  });

  describe("content", () => {
    it("renders the lead with its colon before the value", () => {
      render(<Component lead="Owner" value="Bob" onClick={vi.fn()} />);

      expect(screen.getByText("Owner:")).toHaveClass("lead");
      expect(screen.getByText("Bob")).toHaveClass("value");
    });

    it("renders a design-system icon before the text", () => {
      render(<Component value="Archive" icon="archive" onClick={vi.fn()} />);
      const icon = screen.getByRole("button").querySelector(".icon > svg");

      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.querySelector("use")).toHaveAttribute(
        "href",
        "/icons/archive.svg#archive",
      );
    });

    it("renders the badge after the value", () => {
      render(
        <Component
          value="Projects"
          badge={<span data-testid="badge">3</span>}
          onClick={vi.fn()}
        />,
      );
      const badge = screen.getByTestId("badge");

      expect(badge.parentElement).toHaveClass("badge");
      expect(screen.getByText("Projects").nextElementSibling).toBe(
        badge.parentElement,
      );
    });
  });

  describe("title", () => {
    it("exposes the lead and value as a native tooltip", () => {
      render(<Component lead="Owner" value="Bob" onClick={vi.fn()} />);

      expect(screen.getByRole("button")).toHaveAttribute("title", "Owner: Bob");
    });

    it("uses the value alone without a lead", () => {
      render(<Component value="Ubuntu" onClick={vi.fn()} />);

      expect(screen.getByRole("button")).toHaveAttribute("title", "Ubuntu");
    });

    it("accepts a native title override", () => {
      render(
        <Component value="Ubuntu" title="Distribution" onClick={vi.fn()} />,
      );

      expect(screen.getByRole("button")).toHaveAttribute(
        "title",
        "Distribution",
      );
    });
  });

  describe("classes", () => {
    it("orders the base, severity, release and consumer classes", () => {
      render(
        <Component
          value="Running"
          severity="information"
          release="beta"
          className="custom"
          onClick={vi.fn()}
        />,
      );

      expect(screen.getByRole("button").className).toBe(
        "ds chip information beta custom",
      );
    });
  });

  describe("action union", () => {
    it("rejects a chip with both actions, with neither, or with stray dismissProps", () => {
      const both = (
        // @ts-expect-error - a chip cannot have both onClick and onDismiss
        <Component value="Bob" onClick={vi.fn()} onDismiss={vi.fn()} />
      );
      const neither = (
        // @ts-expect-error - a chip needs onClick or onDismiss; use a Tag for read-only metadata
        <Component value="Bob" />
      );
      const strayDismissProps = (
        // @ts-expect-error - dismissProps only exists on a dismissible chip
        <Component value="Bob" onClick={vi.fn()} dismissProps={{}} />
      );

      expect([both, neither, strayDismissProps]).toHaveLength(3);
    });
  });

  describe("design-system props", () => {
    it.each([
      ["button", { onClick: vi.fn() }],
      ["span", { onDismiss: vi.fn() }],
    ] as const)("do not leak to the DOM from the %s root", (_, action) => {
      const props = {
        lead: "Owner",
        value: "Bob",
        icon: "user",
        badge: <span>3</span>,
        severity: "information",
        release: "beta",
        ...action,
      } as ChipProps;
      render(<Component {...props} data-testid="chip" />);
      const chip = screen.getByTestId("chip");

      for (const leaked of [
        "lead",
        "value",
        "icon",
        "badge",
        "severity",
        "release",
      ]) {
        expect(chip).not.toHaveAttribute(leaked);
      }
    });
  });
});
