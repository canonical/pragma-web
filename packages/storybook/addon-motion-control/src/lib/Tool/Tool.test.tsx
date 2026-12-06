import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

describe("Tool", () => {
  it("shows its settings, at the defaults before the global is set", () => {
    const { container } = renderInTheme(
      <Tool globals={{}} locked={false} onChange={vi.fn()} className="mine" />,
    );
    expect(
      container.querySelector(".ds.motion-control-tool.mine"),
    ).toBeTruthy();
    expect(container.textContent).toBe("System motionAs each scene says");
  });
  it("shows a setting other than the default", () => {
    const { container } = renderInTheme(
      <Tool
        globals={{ reducedMotion: "always", lazy: "everywhere" }}
        locked={false}
        onChange={vi.fn()}
      />,
    );
    expect(container.textContent).toBe("Reduced motionEverywhere");
  });
  it("sets the global the reader picks, keeping the other setting", async () => {
    const onChange = vi.fn();
    renderInTheme(
      <Tool globals={{ lazy: "near" }} locked={false} onChange={onChange} />,
    );
    await open(/^Motion/);
    await pick("Full motion");
    await open(/^Where scenes play/);
    await pick("Everywhere");
    expect(onChange.mock.calls).toEqual([
      [{ lazy: "near", reducedMotion: "never" }],
      [{ lazy: "everywhere" }],
    ]);
  });
  it("is locked when the story sets the global itself, and says so", () => {
    renderInTheme(
      <Tool globals={{ reducedMotion: "always" }} locked onChange={vi.fn()} />,
    );
    const motion = screen.getByRole("button", { name: /^Motion/ });
    expect(motion.getAttribute("aria-disabled")).toBe("true");
    expect(
      screen
        .getByRole("button", { name: /^Where scenes play/ })
        .getAttribute("aria-disabled"),
    ).toBe("true");
  });
});
