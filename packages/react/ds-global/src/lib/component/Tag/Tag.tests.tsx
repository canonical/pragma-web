import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Component from "./Tag.js";

describe("Tag component", () => {
  describe("root", () => {
    it("renders as a span with the base classes", () => {
      render(<Component value="Ubuntu" data-testid="tag" />);
      const tag = screen.getByTestId("tag");

      expect(tag.tagName).toBe("SPAN");
      expect(tag).toHaveClass("ds", "tag");
    });

    it("is read-only: it exposes no control and takes no focus", () => {
      render(
        <Component
          lead="Status"
          value="Active"
          icon="archive"
          data-testid="tag"
        />,
      );
      const tag = screen.getByTestId("tag");

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(tag).not.toHaveAttribute("tabindex");
      tag.focus();
      expect(tag).not.toHaveFocus();
    });

    it("forwards native props to the span root", () => {
      const onMouseEnter = vi.fn();
      render(
        <Component
          value="Ubuntu"
          id="distro"
          aria-describedby="hint"
          onMouseEnter={onMouseEnter}
          data-testid="tag"
        />,
      );
      const tag = screen.getByTestId("tag");
      fireEvent.mouseEnter(tag);

      expect(tag).toHaveAttribute("id", "distro");
      expect(tag).toHaveAttribute("aria-describedby", "hint");
      expect(onMouseEnter).toHaveBeenCalledOnce();
    });
  });

  describe("content", () => {
    it("renders the lead with its colon before the value", () => {
      render(<Component lead="Status" value="Active" />);

      expect(screen.getByText("Status:")).toHaveClass("lead");
      expect(screen.getByText("Active")).toHaveClass("value");
    });

    it("reads as 'lead: value', with a space after the colon", () => {
      render(<Component lead="Status" value="Active" data-testid="tag" />);

      expect(screen.getByTestId("tag").textContent).toBe("Status: Active");
    });

    it("renders no lead without one", () => {
      render(<Component value="Active" data-testid="tag" />);

      expect(
        screen.getByTestId("tag").querySelector(".lead"),
      ).not.toBeInTheDocument();
    });

    it("renders a decorative design-system icon", () => {
      render(<Component value="Archived" icon="archive" data-testid="tag" />);
      const icon = screen.getByTestId("tag").querySelector(".icon > svg");

      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.querySelector("use")).toHaveAttribute(
        "href",
        "/icons/archive.svg#archive",
      );
    });

    it("orders the icon, lead, value and badge", () => {
      render(
        <Component
          lead="Projects"
          value="Active"
          icon="archive"
          badge={<span>3</span>}
          data-testid="tag"
        />,
      );
      const slots = Array.from(
        screen.getByTestId("tag").children,
        (child) => child.className,
      );

      expect(slots).toEqual(["icon", "lead", "value", "badge"]);
    });

    it("wraps the badge in its slot", () => {
      render(
        <Component value="Active" badge={<span data-testid="badge">3</span>} />,
      );

      expect(screen.getByTestId("badge").parentElement).toHaveClass("badge");
    });
  });

  describe("title", () => {
    it("exposes the lead and value as a native tooltip", () => {
      render(<Component lead="Status" value="Active" data-testid="tag" />);

      expect(screen.getByTestId("tag")).toHaveAttribute(
        "title",
        "Status: Active",
      );
    });

    it("uses the value alone without a lead", () => {
      render(<Component value="Ubuntu" data-testid="tag" />);

      expect(screen.getByTestId("tag")).toHaveAttribute("title", "Ubuntu");
    });

    it("accepts a native title override", () => {
      render(
        <Component value="Ubuntu" title="Distribution" data-testid="tag" />,
      );

      expect(screen.getByTestId("tag")).toHaveAttribute(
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
          data-testid="tag"
        />,
      );

      expect(screen.getByTestId("tag").className).toBe(
        "ds tag information beta custom",
      );
    });
  });

  describe("props", () => {
    it("requires a value and takes no children", () => {
      const withoutValue = (
        // @ts-expect-error - a tag needs a value
        <Component lead="Status" />
      );
      const withChildren = (
        // @ts-expect-error - a tag's text comes from value and lead
        <Component value="Active">Active</Component>
      );

      expect([withoutValue, withChildren]).toHaveLength(2);
    });

    it("do not leak design-system props to the DOM", () => {
      render(
        <Component
          lead="Status"
          value="Active"
          icon="archive"
          badge={<span>3</span>}
          severity="information"
          release="beta"
          data-testid="tag"
        />,
      );
      const tag = screen.getByTestId("tag");

      for (const leaked of [
        "lead",
        "value",
        "icon",
        "badge",
        "severity",
        "release",
      ]) {
        expect(tag).not.toHaveAttribute(leaked);
      }
    });
  });
});
