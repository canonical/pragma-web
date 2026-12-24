import { render } from "lit";
import { describe, expect, it, vi } from "vitest";
import renderButton from "./renderButton.js";

const draw = (props: Parameters<typeof renderButton>[0]): HTMLButtonElement => {
  const container = document.createElement("div");
  render(renderButton(props), container);
  const button = container.querySelector("button");
  if (button === null) throw new Error("expected the button");
  return button;
};

describe("renderButton", () => {
  it("draws the design system's button on the face asked for, found by its control", () => {
    const onClick = vi.fn();
    const button = draw({
      importance: "tertiary",
      label: "Clear",
      className: "clear",
      control: "clear:one",
      onClick,
    });

    button.click();

    expect(button.type).toBe("button");
    expect(button.className).toBe("ds button tertiary clear");
    expect(button.querySelector(".label")?.textContent).toBe("Clear");
    expect(button.dataset.control).toBe("clear:one");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("draws an icon alone under a name, and an invoker's command", () => {
    const button = draw({
      importance: "tertiary",
      icon: "close",
      ariaLabel: "Close filters",
      commandFor: "sheet",
      command: "close",
    });

    expect(button.querySelector(".icon svg")).not.toBeNull();
    expect(button.querySelector(".label")).toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Close filters");
    expect(button.getAttribute("commandfor")).toBe("sheet");
    expect(button.getAttribute("command")).toBe("close");
  });

  it("is a toggle only where it is told which way it stands", () => {
    const read = (pressed?: boolean) =>
      draw({ importance: "secondary", label: "Table", pressed }).getAttribute(
        "aria-pressed",
      );

    expect(read()).toBeNull();
    expect(read(true)).toBe("true");
    expect(read(false)).toBe("false");
  });
});
