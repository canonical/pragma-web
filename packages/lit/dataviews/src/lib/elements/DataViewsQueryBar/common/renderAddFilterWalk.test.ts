import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderAddFilterWalk from "./renderAddFilterWalk.js";

const MESSAGES = { addFilter: "Add filter", goBack: "Back", addClause: "Add" };

const draw = (walk: Parameters<typeof renderAddFilterWalk>[0]["walk"]) => {
  const sheet = {
    startWalk: vi.fn(),
    goBack: vi.fn(),
    choose: vi.fn(),
    type: vi.fn(),
    add: vi.fn(),
    press: vi.fn(() => true),
  };
  const root = drawTemplate(
    renderAddFilterWalk({ walk, sheet, messages: MESSAGES }),
  ).firstElementChild as HTMLElement;
  return { root, sheet };
};

describe("renderAddFilterWalk", () => {
  it("is one button while it is closed, found by the id focus comes back to", () => {
    const { root, sheet } = draw({ step: "closed", id: "walk:start" });

    root.querySelector("button")?.click();

    expect(root.className).toBe("ds data-views-query-bar-add-filter-walk");
    expect(root.querySelector("button")?.dataset.control).toBe("walk:start");
    expect(sheet.startWalk).toHaveBeenCalledTimes(1);
  });

  it("draws a step's options as a listbox named by the step, one of them the tab stop, and hears its keys", () => {
    const { root, sheet } = draw({
      step: "field",
      label: "Choose a field",
      fault: null,
      kind: "list",
      id: "walk:list",
      multiple: false,
      loading: false,
      emptyText: null,
      tabStop: "walk:status",
      options: [
        {
          id: "walk:status",
          label: "status",
          hint: "choices",
          name: "status, choices",
          selected: true,
        },
        {
          id: "walk:pool",
          label: "pool",
          hint: null,
          name: "pool",
          selected: false,
        },
      ],
    });
    const list = root.querySelector('[role="listbox"]');
    const [status, pool] =
      root.querySelectorAll<HTMLElement>('[role="option"]');
    const key = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });

    pool?.click();
    status?.dispatchEvent(key);
    root.querySelector<HTMLElement>(".back")?.click();

    expect(root.className).toContain(" open");
    expect(list?.className).toBe("ds data-views-query-bar-step-listbox");
    expect(list?.getAttribute("aria-label")).toBe("Choose a field");
    expect(root.querySelector(".step")?.textContent).toBe("Choose a field");
    expect([
      status?.getAttribute("tabindex"),
      pool?.getAttribute("tabindex"),
    ]).toEqual(["0", "-1"]);
    expect(status?.getAttribute("aria-label")).toBe("status, choices");
    expect(status?.getAttribute("aria-selected")).toBe("true");
    expect(pool?.hasAttribute("aria-selected")).toBe(false);
    expect(sheet.choose).toHaveBeenCalledExactlyOnceWith("walk:pool");
    expect(sheet.press).toHaveBeenCalledWith(
      "walk:status",
      expect.objectContaining({ key: "ArrowDown" }),
    );
    expect(key.defaultPrevented).toBe(true);
    expect(sheet.goBack).toHaveBeenCalledTimes(1);
  });

  it("draws a typed value as a labelled input with its format and its fault, and adds it", () => {
    const { root, sheet } = draw({
      step: "value",
      label: "Type a value",
      fault: "Not a number.",
      kind: "input",
      id: "walk:input",
      inputLabel: "Value of cores",
      value: "x",
      format: "A whole number",
      template: null,
    });
    const input = root.querySelector("input");
    if (input === null) throw new Error("expected the input");

    input.value = "4";
    input.dispatchEvent(new Event("input"));
    root.querySelector<HTMLElement>(".commit")?.click();

    expect(root.querySelector("label")?.htmlFor).toBe(input.id);
    expect(
      (input.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => root.querySelector(`#${id}`)?.textContent),
    ).toEqual(["A whole number", "Not a number."]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(sheet.type).toHaveBeenCalledExactlyOnceWith("4");
    expect(sheet.add).toHaveBeenCalledTimes(1);
  });
});
