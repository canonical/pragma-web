import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Expandable from "./Expandable.js";

describe("Expandable", () => {
  it("renders the heading and, when expanded, its children", () => {
    render(
      <Expandable heading="Hardware" defaultExpanded>
        <li>Machines</li>
      </Expandable>,
    );
    expect(screen.getByText("Hardware")).toBeInTheDocument();
    expect(screen.getByText("Machines")).toBeInTheDocument();
  });

  it("starts closed by default", () => {
    const { container } = render(
      <Expandable heading="Hardware">
        <li>Machines</li>
      </Expandable>,
    );
    expect(container.querySelector("details")).not.toHaveAttribute("open");
  });

  it("starts open when defaultExpanded is set", () => {
    const { container } = render(
      <Expandable heading="Hardware" defaultExpanded>
        <li>Machines</li>
      </Expandable>,
    );
    expect(container.querySelector("details")).toHaveAttribute("open");
  });

  it("toggles open/closed when the summary is activated", () => {
    const { container } = render(
      <Expandable heading="Hardware">
        <li>Machines</li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    const summary = container.querySelector("summary") as HTMLElement;

    expect(details).not.toHaveAttribute("open");
    fireEvent.click(summary);
    expect(details).toHaveAttribute("open");
    fireEvent.click(summary);
    expect(details).not.toHaveAttribute("open");
  });

  it("moves focus to the first child when opened from the keyboard", async () => {
    const { container } = render(
      <Expandable heading="Help">
        <li>
          <a href="/legal">Legal</a>
        </li>
      </Expandable>,
    );
    const summary = container.querySelector("summary") as HTMLElement;
    // A keyboard-activated click carries no pointer detail.
    fireEvent.click(summary, { detail: 0 });
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Legal" })).toHaveFocus(),
    );
  });

  it("leaves focus alone when opened with a pointer", async () => {
    const { container } = render(
      <Expandable heading="Help">
        <li>
          <a href="/legal">Legal</a>
        </li>
      </Expandable>,
    );
    const summary = container.querySelector("summary") as HTMLElement;
    fireEvent.click(summary, { detail: 1 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByRole("link", { name: "Legal" })).not.toHaveFocus();
  });

  it("ignores toggling when disabled", () => {
    const { container } = render(
      <Expandable heading="Hardware" disabled>
        <li>Machines</li>
      </Expandable>,
    );
    const li = container.firstElementChild;
    expect(li).toHaveAttribute("data-disabled");

    const details = container.querySelector("details") as HTMLDetailsElement;
    const summary = container.querySelector("summary") as HTMLElement;
    fireEvent.click(summary);
    expect(details).not.toHaveAttribute("open");
  });

  it("re-opens when the defaultExpanded seed flips true on a mounted instance", () => {
    // The seed is live: routing to a nested sub-item flips it true, and the
    // disclosure must re-open (NavTree derives the seed from whether this
    // node's branch is the selected one).
    const { rerender, container } = render(
      <Expandable heading="Hardware">
        <li>Machines</li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    expect(details).not.toHaveAttribute("open");

    rerender(<Expandable heading="Hardware" defaultExpanded />);
    expect(details).toHaveAttribute("open");
  });

  it("respects a manual collapse: the disclosure never re-opens while the seed is unchanged", () => {
    const { rerender, container } = render(
      <Expandable heading="Hardware" defaultExpanded>
        <li>Machines</li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    const summary = container.querySelector("summary") as HTMLElement;

    // User collapses manually…
    fireEvent.click(summary);
    expect(details).not.toHaveAttribute("open");

    // …and it stays collapsed while the seed is unchanged (the effect only
    // re-opens when the seed FLIPS true; an unchanged true does nothing).
    rerender(<Expandable heading="Hardware" defaultExpanded />);
    expect(details).not.toHaveAttribute("open");
  });

  it("does not force-close when the seed flips back to false (never auto-closes)", () => {
    const { rerender, container } = render(
      <Expandable heading="Hardware" defaultExpanded>
        <li>Machines</li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    expect(details).toHaveAttribute("open");

    rerender(<Expandable heading="Hardware" />);
    expect(details).toHaveAttribute("open");
  });

  it("collapses when a child row is activated (collapseOnChildClick)", () => {
    const { container } = render(
      <Expandable heading="User" defaultExpanded collapseOnChildClick>
        <li>
          <a href="/profile">Profile</a>
        </li>
        <li>
          <button type="button">Log out</button>
        </li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    expect(details).toHaveAttribute("open");

    fireEvent.click(screen.getByRole("link", { name: "Profile" }));
    expect(details).not.toHaveAttribute("open");

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(details).not.toHaveAttribute("open");
  });

  it("does not collapse on child-row clicks without collapseOnChildClick", () => {
    const { container } = render(
      <Expandable heading="Hardware" defaultExpanded>
        <li>
          <a href="/machines">Machines</a>
        </li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(screen.getByRole("link", { name: "Machines" }));
    expect(details).toHaveAttribute("open");
  });

  it("collapses only for row activations, not clicks elsewhere in the panel", () => {
    const { container } = render(
      <Expandable heading="User" defaultExpanded collapseOnChildClick>
        <li>
          <span>Plain label</span>
        </li>
      </Expandable>,
    );
    const details = container.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(screen.getByText("Plain label"));
    expect(details).toHaveAttribute("open");
  });

  it("applies custom className", () => {
    const { container } = render(
      <Expandable heading="Hardware" className="custom-class" />,
    );
    const el = container.firstElementChild;
    expect(el?.className).toContain("ds side-navigation-item");
    expect(el).toHaveAttribute("data-variant", "expandable");
    expect(el?.className).toContain("custom-class");
  });

  it("gates the caret's rotation transition behind prefers-reduced-motion", () => {
    // jsdom doesn't apply this package's CSS (confirmed in PR3/PR6 — nested
    // `&` rules and @media blocks aren't evaluated against computed styles
    // here), so this asserts the guard exists in the stylesheet source
    // rather than a computed transition value. Vitest runs with cwd at the
    // package root, so a cwd-relative path resolves reliably regardless of
    // how the test module's own URL is transformed.
    const css = readFileSync(
      join(
        process.cwd(),
        "src/lib/component/SideNavigation/common/Item/common/Expandable/styles.css",
      ),
      "utf-8",
    );
    const mediaBlockStart = css.indexOf(
      "@media (prefers-reduced-motion: no-preference)",
    );
    expect(mediaBlockStart).toBeGreaterThan(-1);
    const transitionIndex = css.indexOf("transition: transform");
    expect(transitionIndex).toBeGreaterThan(mediaBlockStart);
  });

  it("wires the children panel to the summary with unique anchor names (CSS anchor positioning)", () => {
    const { container } = render(
      <>
        <Expandable heading="Hardware">
          <li>Machines</li>
        </Expandable>
        <Expandable heading="Software">
          <li>Packages</li>
        </Expandable>
      </>,
    );
    const summaries = container.querySelectorAll("summary");
    const panels = container.querySelectorAll(".children");

    // Each summary anchors, each panel is positioned against its own
    // summary's anchor — distinct names, same --sidenav-expandable- prefix.
    const names = Array.from(summaries).map((summary) =>
      (summary as HTMLElement).style.getPropertyValue("anchor-name"),
    );
    const targets = Array.from(panels).map((panel) =>
      (panel as HTMLElement).style.getPropertyValue("position-anchor"),
    );

    expect(names).toHaveLength(2);
    expect(targets).toEqual(names);
    names.forEach((name) => {
      expect(name).toMatch(/^--sidenav-expandable-/);
      // Ident-safe: no colons or other characters that break a dashed-ident.
      expect(name).toMatch(/^--[a-zA-Z0-9-]+$/);
    });
    expect(new Set(names).size).toBe(2);
  });
});
