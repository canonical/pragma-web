import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  KEY_FRAME_PLAYER,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
} from "../../constants.js";
import renderInTheme from "../../testing/renderInTheme.js";
import type { MotionGlobals } from "../types.js";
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
const isSwitchLocked = (): boolean =>
  screen
    .getByRole("switch", { name: "Player in the frame" })
    .getAttribute("aria-disabled") === "true";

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
    expect(isSwitchLocked()).toBe(false);
  });
  it("shows each scene's own player in the frame when pressed, hides it again when pressed again, and is locked on its own", () => {
    const onChange = vi.fn();
    const { rerender } = renderInTheme(
      <Tool globals={{}} onChange={onChange} />,
    );
    const toggle = (): HTMLElement =>
      screen.getByRole("switch", { name: "Player in the frame" });
    expect(toggle().getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggle());
    rerender(
      <Tool globals={{ motionFramePlayer: "shown" }} onChange={onChange} />,
    );
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle());
    expect(onChange.mock.calls).toEqual([
      [{ [KEY_FRAME_PLAYER]: "shown" }],
      [{ [KEY_FRAME_PLAYER]: "hidden" }],
    ]);
    rerender(
      <Tool
        globals={{ motionFramePlayer: "shown" }}
        locked={{ motionFramePlayer: "set by the story" }}
        onChange={onChange}
      />,
    );
    expect(isSwitchLocked()).toBe(true);
    expect(isLocked(/^Motion/)).toBe(false);
  });
  it("stays open with focus on the options as the reader browses them by key, each one taken as it is reached", async () => {
    // As in Storybook, the global the reader picks comes back as the control's setting.
    const Harness = () => {
      const [globals, setGlobals] = useState<MotionGlobals>({});
      return (
        <Tool
          globals={globals}
          onChange={(next) => setGlobals((last) => ({ ...last, ...next }))}
        />
      );
    };
    renderInTheme(<Harness />);
    await open(/^Motion/);
    for (const name of ["System motion", "Reduced motion", "Full motion"]) {
      await act(async () => {
        fireEvent.keyDown(document.activeElement as Element, {
          key: "ArrowDown",
        });
      });
      expect(document.activeElement).toBe(screen.getByRole("option", { name }));
    }
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Motion/ }).textContent).toBe(
      "Full motion",
    );
  });
  it("shows a setting that changes from outside", () => {
    const { container, rerender } = renderInTheme(
      <Tool globals={{}} onChange={vi.fn()} />,
    );
    rerender(<Tool globals={{ motionLazy: "near" }} onChange={vi.fn()} />);
    expect(container.textContent).toBe("System motionOnly near the viewport");
  });
});
