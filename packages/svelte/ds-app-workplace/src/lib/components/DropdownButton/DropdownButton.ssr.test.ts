import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Component from "./DropdownButton.svelte";

describe("DropdownButton SSR", () => {
  const groups = [
    [{ value: "name", label: "Name" }],
    [
      { value: "tenure", label: "Tenure" },
      { value: "level", label: "Level", disabled: true },
    ],
  ];

  it("renders a named native trigger connected to a closed menu", () => {
    const page = render(Component, {
      props: { groups, value: "name", "aria-label": "Sort by" },
    });
    const trigger = page.getByRole("button", { name: "Sort by" });
    const menu = page.container.querySelector('[role="menu"]');

    expect(trigger.getAttribute("type")).toBe("button");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("popovertarget")).toBe(menu?.id);
    expect(trigger.getAttribute("aria-controls")).toBe(menu?.id);
    expect(menu?.getAttribute("popover")).toBe("auto");
    expect(menu?.getAttribute("aria-labelledby")).toBe(trigger.id);
  });

  it("renders grouped radio choices and identifies disabled items", () => {
    const page = render(Component, { props: { groups, value: "tenure" } });
    const choices = page.getAllByRole("menuitemradio", { hidden: true });

    expect(choices).toHaveLength(3);
    expect(
      page.getByRole("menuitemradio", { checked: true, hidden: true }),
    ).toBe(choices[1]);
    expect(
      page.getAllByRole("menuitemradio", { checked: false, hidden: true }),
    ).toContain(choices[0]);
    expect(choices[2].getAttribute("aria-disabled")).toBe("true");
    expect(choices[2].getAttribute("tabindex")).toBe("-1");
    expect(page.getAllByRole("separator", { hidden: true })).toHaveLength(1);
    expect(page.container.querySelector(".selection-indicator")).toBeNull();
  });

  it("omits empty groups without adding extra separators", () => {
    const page = render(Component, {
      props: { groups: [[], groups[0], [], []], value: "name" },
    });
    expect(page.queryByRole("separator", { hidden: true })).toBeNull();
    expect(
      page.container.querySelectorAll('[role="menuitemradio"]'),
    ).toHaveLength(1);
  });

  it("disables an empty trigger and shows the supplied placeholder", () => {
    const page = render(Component, {
      props: { groups: [], placeholder: "Choose a field" },
    });
    const trigger = page.getByRole("button", { name: "Choose a field" });
    expect(trigger.hasAttribute("disabled")).toBe(true);
  });

  it("passes native attributes and modifiers to the Button", () => {
    const page = render(Component, {
      props: {
        groups,
        value: "name",
        id: "sort",
        class: "custom",
        importance: "secondary",
        disabled: true,
        "data-testid": "trigger",
      },
    });
    const trigger = page.getByRole("button", { name: "Name" });
    expect(trigger.id).toBe("sort");
    expect(trigger.classList.contains("custom")).toBe(true);
    expect(trigger.classList.contains("secondary")).toBe(true);
    expect(trigger.getAttribute("data-testid")).toBe("trigger");
    expect(trigger.hasAttribute("disabled")).toBe(true);
    expect(trigger.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("accepts a separate accessible menu name", () => {
    const page = render(Component, {
      props: { groups, value: "name", menuLabel: "Sort fields" },
    });
    const menu = page.container.querySelector('[role="menu"]');
    expect(menu?.getAttribute("aria-label")).toBe("Sort fields");
    expect(menu?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("leaves missing values unselected instead of reporting an implicit selection", () => {
    const page = render(Component, {
      props: { groups, value: "missing", placeholder: "Choose a field" },
    });
    expect(
      page.queryByRole("menuitemradio", { checked: true, hidden: true }),
    ).toBeNull();
    expect(page.getByRole("button", { name: "Choose a field" })).toBeDefined();
  });
});
