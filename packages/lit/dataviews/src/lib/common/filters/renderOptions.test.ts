import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderOptions from "./renderOptions.js";

const OPTIONS = [
  {
    id: "failed",
    label: "Failed",
    value: "failed",
    checked: true,
    disabled: false,
    count: "2",
  },
  {
    id: "ready",
    label: "Ready",
    value: "ready",
    checked: false,
    disabled: true,
    count: null,
  },
];

describe("renderOptions", () => {
  it("draws a native control per option, described by its count, and runs the one chosen", () => {
    const onChoose = vi.fn();
    const group = drawTemplate(
      html`${renderOptions({
        options: OPTIONS,
        type: "checkbox",
        name: "status",
        prefix: "filters",
        onChoose,
      })}`,
    );
    const [failed, ready] = group.querySelectorAll("input");

    failed?.dispatchEvent(new Event("change"));

    expect(failed?.checked).toBe(true);
    expect(failed?.name).toBe("status");
    expect(failed?.value).toBe("failed");
    expect(failed?.closest("label")?.textContent).toBe("Failed");
    expect(
      group.querySelector(`#${failed?.getAttribute("aria-describedby")}`)
        ?.textContent,
    ).toBe("2");
    expect(ready?.disabled).toBe(true);
    expect(ready?.hasAttribute("aria-describedby")).toBe(false);
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("failed");
  });

  it("leaves out the name where nothing is submitted", () => {
    const group = drawTemplate(
      html`${renderOptions({
        options: OPTIONS,
        type: "radio",
        name: undefined,
        prefix: "filters",
        onChoose: vi.fn(),
      })}`,
    );

    expect(group.querySelector("input")?.hasAttribute("name")).toBe(false);
    expect(group.querySelector("input")?.type).toBe("radio");
  });
});
