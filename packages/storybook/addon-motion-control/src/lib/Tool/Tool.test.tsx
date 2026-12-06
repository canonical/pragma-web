import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { convert, ThemeProvider, themes } from "storybook/theming";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KEY_LAZY, KEY_REDUCED_MOTION } from "../../constants.js";
import Tool from "./Tool.js";
import type { ToolProps } from "./types.js";

afterEach(cleanup);

/** The toolbar's controls, in the theme Storybook's own controls are drawn in. */
const renderTool = (props: ToolProps) =>
  render(
    <ThemeProvider theme={convert(themes.light)}>
      <Tool {...props} />
    </ThemeProvider>,
  );

describe("Tool", () => {
  it("shows its settings, at the defaults", () => {
    const { container } = renderTool({
      reducedMotion: "default",
      lazy: "default",
      onChange: vi.fn(),
      className: "mine",
    });
    expect(container.querySelector(".motion-control-tool.mine")).toBeTruthy();
    expect(container.textContent).toBe("System motionAs each scene says");
  });
  it("shows a setting other than the default", () => {
    const { container } = renderTool({
      reducedMotion: "on",
      lazy: "off",
      onChange: vi.fn(),
    });
    expect(container.textContent).toBe("Reduced motionEverywhere");
  });
  it("sets the globals the reader picks", async () => {
    const onChange = vi.fn();
    renderTool({ reducedMotion: "default", lazy: "default", onChange });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Motion/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "Full motion" }));
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /^Where scenes play/ }),
      );
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("option", { name: "Only near the viewport" }),
      );
    });
    expect(onChange.mock.calls).toEqual([
      [KEY_REDUCED_MOTION, "off"],
      [KEY_LAZY, "on"],
    ]);
  });
});
