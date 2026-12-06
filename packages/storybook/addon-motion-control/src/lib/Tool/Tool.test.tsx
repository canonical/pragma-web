import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KEY_LAZY, KEY_REDUCED_MOTION } from "../../constants.js";
import renderInTheme from "../../testing/renderInTheme.js";
import Tool from "./Tool.js";

afterEach(cleanup);

const open = async (name: RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};
const pick = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("option", { name }));
  });
};
const isLocked = (name: RegExp): boolean =>
  screen.getByRole("button", { name }).getAttribute("aria-disabled") === "true";

describe("Tool", () => {
  it("shows its settings, at the defaults before the globals are set", () => {
    const { container } = renderInTheme(
      <Tool globals={{}} onChange={vi.fn()} className="mine" />,
    );
    expect(
      container.querySelector(".ds.motion-control-tool.mine"),
    ).toBeTruthy();
    expect(container.textContent).toBe("System motionAs each scene says");
    expect(isLocked(/^Motion/)).toBe(false);
  });
  it("shows a setting other than the default", () => {
    const { container } = renderInTheme(
      <Tool
        globals={{ motionReducedMotion: "always", motionLazy: "everywhere" }}
        onChange={vi.fn()}
      />,
    );
    expect(container.textContent).toBe("Reduced motionEverywhere");
  });
  it("sets the global the reader picks, and that one only", async () => {
    const onChange = vi.fn();
    renderInTheme(
      <Tool globals={{ motionLazy: "near" }} onChange={onChange} />,
    );
    await open(/^Motion/);
    await pick("Full motion");
    await open(/^Where scenes play/);
    await pick("Everywhere");
    expect(onChange.mock.calls).toEqual([
      [{ [KEY_REDUCED_MOTION]: "never" }],
      [{ [KEY_LAZY]: "everywhere" }],
    ]);
  });
  it("locks each control on its own", () => {
    renderInTheme(
      <Tool
        globals={{ motionReducedMotion: "always" }}
        locked={{ motionReducedMotion: "set by the story" }}
        onChange={vi.fn()}
      />,
    );
    expect(isLocked(/^Motion/)).toBe(true);
    expect(isLocked(/^Where scenes play/)).toBe(false);
  });
});
