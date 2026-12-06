import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createElement, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import renderInTheme from "../../testing/renderInTheme.js";
import type { ReducedMotionSetting } from "../types.js";
import Tool from "./Tool.js";

// Storybook draws a control's tooltip only once a pointer rests on it, which the test browser has none of: the
// tooltip is read as the control is handed it.
let tooltip: unknown;
vi.mock("storybook/internal/components", async (load) => {
  const actual = await load<typeof import("storybook/internal/components")>();
  return {
    ...actual,
    Select: (props: Parameters<typeof actual.Select>[0]) => {
      tooltip = props.tooltip;
      return createElement(actual.Select, props);
    },
  };
});

afterEach(cleanup);

const findControl = (): HTMLElement =>
  screen.getByRole("button", { name: /^Reduced motion/ });
const open = async () => {
  await act(async () => {
    fireEvent.click(findControl());
  });
};
const pick = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("option", { name }));
  });
};
const isLocked = (): boolean =>
  findControl().getAttribute("aria-disabled") === "true";

describe("Tool", () => {
  it("shows the setting, at its default before the global is set", () => {
    const { container } = renderInTheme(
      <Tool onChange={vi.fn()} className="mine" />,
    );
    expect(
      container.querySelector(".ds.motion-control-tool.mine"),
    ).toBeTruthy();
    expect(container.textContent).toBe("Motion:System");
    expect(isLocked()).toBe(false);
  });
  it("shows a setting other than the default", () => {
    const { container } = renderInTheme(
      <Tool reducedMotion="always" onChange={vi.fn()} />,
    );
    expect(container.textContent).toBe("Motion:Reduced");
  });
  it("offers System, Reduced and Full, and tells of the one the reader picks", async () => {
    const onChange = vi.fn();
    renderInTheme(<Tool onChange={onChange} />);
    await open();
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["System", "Reduced", "Full"]);
    await pick("Full");
    expect(onChange.mock.calls).toEqual([["never"]]);
  });
  it("names itself apart from other controls with a System, and says it sets motion-control scenes only, not the CSS media query", () => {
    renderInTheme(<Tool onChange={vi.fn()} />);
    expect(findControl().getAttribute("aria-label")).toBe(
      "Reduced motion System",
    );
    expect(findControl().textContent).toBe("Motion:System");
    expect(tooltip).toBe(
      "Reduced motion for motion-control scenes only, not the CSS prefers-reduced-motion",
    );
  });
  it("is locked when told why, and says why", () => {
    renderInTheme(
      <Tool
        reducedMotion="always"
        locked="set by the story"
        onChange={vi.fn()}
      />,
    );
    expect(isLocked()).toBe(true);
    expect(tooltip).toMatch(/prefers-reduced-motion \(set by the story\)$/);
  });
  it("stays open with focus on the options as the reader browses them by key, each one taken as it is reached", async () => {
    // As in Storybook, the setting the reader picks comes back as the control's setting.
    const Harness = () => {
      const [setting, setSetting] = useState<ReducedMotionSetting>();
      return <Tool reducedMotion={setting} onChange={setSetting} />;
    };
    renderInTheme(<Harness />);
    await open();
    for (const name of ["System", "Reduced", "Full"]) {
      await act(async () => {
        fireEvent.keyDown(document.activeElement as Element, {
          key: "ArrowDown",
        });
      });
      expect(document.activeElement).toBe(screen.getByRole("option", { name }));
    }
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(findControl().textContent).toBe("Motion:Full");
  });
  it("shows a setting that changes from outside", () => {
    const { container, rerender } = renderInTheme(<Tool onChange={vi.fn()} />);
    rerender(<Tool reducedMotion="never" onChange={vi.fn()} />);
    expect(container.textContent).toBe("Motion:Full");
  });
});
