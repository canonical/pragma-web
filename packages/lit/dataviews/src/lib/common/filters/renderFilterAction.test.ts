import { render } from "lit";
import { describe, expect, it, vi } from "vitest";
import renderFilterAction from "./renderFilterAction.js";

const ACTION = { id: "cpu:clear", label: "Clear cpu", href: "/m?q=a" };

const draw = (scripted: boolean, href: string | null = ACTION.href) => {
  const onChoose = vi.fn();
  const container = document.createElement("div");
  render(
    renderFilterAction({
      action: { ...ACTION, href },
      className: "clear",
      scripted,
      onChoose,
    }),
    container,
  );
  return { control: container.firstElementChild, onChoose };
};

describe("renderFilterAction", () => {
  it("is a button that runs with its id once scripts run", () => {
    const { control, onChoose } = draw(true);

    (control as HTMLElement).click();

    expect(control?.localName).toBe("button");
    expect(control?.className).toBe("ds button tertiary clear");
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("cpu:clear");
  });

  it("is a link before, found by the same id, and nothing where it leads nowhere", () => {
    const { control } = draw(false);

    expect(control?.localName).toBe("a");
    expect(control?.getAttribute("href")).toBe("/m?q=a");
    expect(control?.getAttribute("data-control")).toBe("cpu:clear");
    expect(draw(false, null).control).toBeNull();
  });
});
